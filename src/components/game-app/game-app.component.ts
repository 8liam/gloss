import { mountUi } from '../ui-root/ui-root.component';
import type { UiHandle, UiScreen } from '../ui-root/ui-root.types';
import { createAudioSystem } from '../../lib/audio';
import { APP_TOAST_TITLES, FAST_BOOT_TIMING } from '../../lib/app/app.config';
import type { AppQuery, PlayMode } from '../../lib/app/app.types';
import { indexedDbGhostBackend, PersistentGhostStore } from '../../lib/app/ghost-db';
import { keyLabel } from '../../lib/app/key-label';
import { districtAreas, registryLevelSource } from '../../lib/app/level-source';
import { PlaySession } from '../../lib/app/play-session';
import { SoundEmitters } from '../../lib/app/sound-emitters';
import { EventBus, type GameSettings, type SimSnapshot, type Vec3Tuple } from '../../lib/contracts';
import { createEngine } from '../../lib/engine/engine';
import { districtName, DISTRICT_TEXT } from '../../lib/game';
import { createInputController } from '../../lib/input/input-controller';
import { createSaveStore, createSettingsStore, createUiPrefsStore } from '../../lib/persistence';
import { GAME_APP_TEXT, UI_TO_AUDIO_SOUND, WORLD_SCREENS } from './game-app.config';

declare global {
  interface Window {
    /** Frames rendered; e2e tests wait on it. */
    __glossFrames?: number;
    /** Player feet position (Source units) at the last rendered frame, or null with no game running. */
    __glossPlayer?: Vec3Tuple | null;
    /** Current area id, or null. */
    __glossArea?: string | null;
  }
}

const isWorldScreen = (screen: UiScreen): boolean => (WORLD_SCREENS as readonly UiScreen[]).includes(screen);

function withPreset(settings: GameSettings, query: AppQuery): GameSettings {
  return query.preset ? { ...settings, graphics: { ...settings.graphics, preset: query.preset } } : settings;
}

/** True inside a user gesture, where pointer lock may be requested. */
function hasUserActivation(): boolean {
  return navigator.userActivation?.isActive ?? true;
}

/**
 * The browser game: boot, title, story or free roam, pause, settings, photo
 * mode, endings and credits, on the same GameSession wiring as the terminal.
 */
export async function startGameApp(canvas: HTMLCanvasElement, uiHost: HTMLElement, query: AppQuery): Promise<void> {
  const bus = new EventBus();
  const settingsStore = createSettingsStore({ bus });
  const saveStore = createSaveStore();
  const prefsStore = createUiPrefsStore();
  const engine = await createEngine(canvas, withPreset(settingsStore.get(), query), { forceWebGL: query.forceWebGL });
  const audio = createAudioSystem(settingsStore.get().audio);
  const input = createInputController(canvas, settingsStore.get().input);
  const ghosts = new PersistentGhostStore(indexedDbGhostBackend());
  await ghosts.hydrate();

  let play: PlaySession | null = null;
  let emitters: SoundEmitters | null = null;
  let snapshot: SimSnapshot | null = null;
  let captureNext = false;
  /** A dialogue was open last frame: pointer lock and keyboard capture are released for its choices. */
  let wasTalking = false;

  const persist = (): void => {
    const save = play?.saveSnapshot();
    if (save) saveStore.update(() => save);
  };

  const release = (): void => {
    input.setKeyboardCapture(false);
    if (input.locked) document.exitPointerLock();
  };

  const stop = (): void => {
    if (!play) return;
    persist();
    play.dispose();
    play = null;
    emitters = null;
    snapshot = null;
    wasTalking = false;
    release();
  };

  const lock = (): void => {
    if (!input.locked && hasUserActivation()) input.requestPointerLock();
  };

  /** Set right after mountUi: the UI's hooks call start(), which talks back to the UI. */
  const uiRef: { current: UiHandle | null } = { current: null };

  const start = (mode: PlayMode): void => {
    stop();
    play = new PlaySession({
      levels: registryLevelSource,
      bus,
      mode,
      storedSave: () => saveStore.get(),
      sink: { save: (data) => void saveStore.update(() => data) },
      ghosts,
      notify: {
        pip: (text) => uiRef.current?.pipSay(text),
        toast: (text, title) => uiRef.current?.toast(text, { title: APP_TOAST_TITLES[title] }),
      },
    });
    if (mode.kind === 'free-roam') uiRef.current?.toast(DISTRICT_TEXT.freeRoam, { title: districtName(mode.area) });
    lock();
  };

  const ui = mountUi(uiHost, {
    bus,
    getSnapshot: () => snapshot,
    settingsStore,
    saveStore,
    prefsStore,
    story: {
      getDialogue: (id) => play?.session.story.getDialogue(id) ?? null,
      playingDialogue: () => play?.session.dialogue() ?? null,
    },
    dialogueActions: {
      choose: (choiceId, option) => void play?.session.choose(choiceId, option),
      close: () => void play?.session.closeDialogue(),
    },
    districts: districtAreas(),
    autoCredits: false,
    initialScreen: query.area ? 'hud' : 'boot',
    ...(query.fastBoot ? { boot: { timing: FAST_BOOT_TIMING } } : {}),
    hooks: {
      onChime: () => audio.playChime(),
      onBlip: (id, text) => audio.blip(id, text),
      onUiSound: (sound) => audio.playUi(UI_TO_AUDIO_SOUND[sound]),
      onStartGame: (mode) => start({ kind: 'story', start: mode }),
      onStartDistrict: (area) => start({ kind: 'free-roam', area }),
      onQuitToTitle: stop,
      onPhotoCapture: () => {
        captureNext = true;
      },
    },
  });
  uiRef.current = ui;

  // Every event reaches the renderer and audio. Dialogue blips come from the box as each line shows.
  bus.onAny((event) => {
    engine.onEvent(event);
    if (event.type !== 'dialogue/line') audio.handleEvent(event);
  });
  // The pause menu's Resume emits on the bus: hand it to the session (which ignores a repeat).
  bus.on('game/paused', (event) => {
    play?.setPaused(event.paused);
    if (!event.paused) lock();
  });

  const talking = (): boolean => play?.session.dialogue() != null;

  const pause = (): void => {
    if (!play || ui.screen() !== 'hud') return;
    play.setPaused(true);
    persist();
  };

  input.onAction((action) => {
    const screen = ui.screen();
    if (action === 'pause') {
      if (screen === 'hud') pause();
      else if (screen === 'pause') play?.setPaused(false);
      else if (screen === 'photo') ui.show('hud');
    } else if (action === 'respawn' && screen === 'hud') play?.respawn();
    else if (action === 'photo-mode' && screen === 'hud' && play) ui.show('photo');
    else if ((action === 'interact' || action === 'jump') && screen === 'hud' && talking()) ui.advanceDialogue();
  });
  // Escape releases pointer lock before the page sees the key: losing the lock mid-run pauses,
  // unless a dialogue is open (the loop released it so the choices get the mouse).
  let wasLocked = false;
  document.addEventListener('pointerlockchange', () => {
    const lost = wasLocked && !input.locked;
    wasLocked = input.locked;
    if (lost && ui.screen() === 'hud' && !talking()) pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') pause();
  });
  window.addEventListener('click', () => {
    if (play && ui.screen() === 'hud' && !play.session.paused && !talking()) lock();
  });
  const unlockAudio = (): void => {
    void audio.unlock();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);

  settingsStore.subscribe((settings) => {
    engine.setSettings(withPreset(settings, query));
    audio.setVolumes(settings.audio);
    input.setSettings(settings.input);
  });
  window.addEventListener('resize', () => engine.resize());

  if (query.area) start({ kind: 'free-roam', area: query.area });

  window.__glossFrames = 0;
  window.__glossPlayer = null;
  window.__glossArea = null;
  let last = performance.now();

  const tick = (now: number): void => {
    const seconds = Math.max(0, (now - last) / 1000);
    last = now;
    const screen = ui.screen();
    // Credits closed or the title came back some other way: the run is over.
    if (play && (screen === 'title' || screen === 'boot')) stop();
    const current = play;
    const inWorld = current !== null && isWorldScreen(screen);
    // Off the world screens the canvas would show the last frame of a finished run.
    canvas.style.visibility = inWorld ? '' : 'hidden';
    if (!current || !inWorld) return;

    const playing = screen === 'hud' && !current.session.paused;
    const inDialogue = current.session.dialogue() !== null;
    // A dialogue's choices need the mouse and Space/Enter: release both while it is open, re-lock after.
    if (inDialogue && !wasTalking && input.locked) document.exitPointerLock();
    if (!inDialogue && wasTalking && playing) lock();
    wasTalking = inDialogue;
    input.setKeyboardCapture(playing && !inDialogue);

    current.frame(seconds, playing, () => input.sample());
    const sim = current.takeNewSim();
    if (sim) {
      engine.loadLevel(sim.level);
      audio.setArea(sim.level.id);
      emitters = new SoundEmitters(sim.level);
    }
    const view = current.takeViewSync();
    if (view) input.setView(view.yaw, view.pitch);
    snapshot = current.sim?.snapshot() ?? null;
    if (snapshot) {
      engine.setLocalView(input.view());
      engine.render(snapshot, current.alpha);
      audio.update(snapshot, seconds);
      if (playing) for (const hit of emitters?.update(snapshot.player.position, current.clock) ?? []) audio.playSfx(hit.sfx, { position: hit.position });
      if (captureNext) {
        captureNext = false;
        saveCanvas(canvas);
      }
      window.__glossFrames = (window.__glossFrames ?? 0) + 1;
      window.__glossPlayer = [...snapshot.player.position];
      window.__glossArea = snapshot.area;
    }
    ui.setPrompt(current.prompt(keyLabel(settingsStore.get().input.keybinds.interact)));
    ui.setObjective(current.objective());
    if (current.creditsDue()) {
      current.endingReached = false;
      current.setPaused(false);
      persist();
      release();
      ui.show(current.session.ending === 'update' ? 'credits-flat' : 'credits');
    }
  };

  // The next frame is booked before this one runs, so one throw never stops the loop. It is reported once.
  let reported = false;
  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    try {
      tick(now);
    } catch (error) {
      if (reported) return;
      reported = true;
      console.error(GAME_APP_TEXT.frameErrorLog, error);
      ui.toast(GAME_APP_TEXT.frameError, { title: GAME_APP_TEXT.frameErrorTitle });
    }
  };
  requestAnimationFrame(frame);
}

/** Photo mode capture: download the canvas as a PNG. Runs right after a render so the buffer is fresh. */
function saveCanvas(canvas: HTMLCanvasElement): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gloss-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
    link.click();
    URL.revokeObjectURL(url);
  });
}
