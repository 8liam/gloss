import { type AppOptions, type Frame, type Key } from 'tui';
import { HUB_AREA_ID, type AreaId, type Level } from '../../lib/contracts';
import { areaExits, bearingTo, DISTRICT_BLURBS, districtName, exitWaypoint, listDistricts, nearestExit, objectiveWaypoint, type AreaExit, type District, type Waypoint } from '../../lib/game';
import { mouseStick } from '../../lib/tui/input/input-mapper';
import { ALL_GLOSSY, glossSampler } from '../../lib/tui/render/gloss-sampler';
import type { Scene, SceneSprite } from '../../lib/tui/render/render.types';
import { buildScene } from '../../lib/tui/render/scene';
import { CameraEffects, cameraPose, movingSprites } from '../../lib/tui/runtime/camera-effects';
import { GameRuntime } from '../../lib/tui/runtime/game-runtime';
import { bootSeconds, drawBoot } from '../boot/boot.component';
import { drawConsent } from '../consent/consent.component';
import { drawCredits } from '../credits/credits.component';
import { drawDialogue } from '../dialogue/dialogue.component';
import { drawDistricts } from '../districts/districts.component';
import { drawGateLabels } from '../gate-labels/gate-labels.component';
import type { GateLabel } from '../gate-labels/gate-labels.types';
import { drawHud } from '../hud/hud.component';
import type { HudProps } from '../hud/hud.types';
import { drawMenu } from '../menu/menu.component';
import { MENU_TEXT, PAUSE_ITEMS, TITLE_ITEMS, type PauseAction, type TitleAction } from '../menu/menu.config';
import { SceneView } from '../scene-view/scene-view.component';
import { SCENE_VIEW_CONFIG } from '../scene-view/scene-view.config';
import { drawSettings } from '../settings/settings.component';
import { SETTINGS_ROW_IDS } from '../settings/settings.config';
import { adjustRow } from '../settings/settings.logic';
import { UI_THEME } from '../shared/ui.config';
import { APP_FPS, APP_KEYS, BENCH_HELD } from './app.config';
import type { BenchResult, GlossAppOptions, Screen, ScreenKind } from './app.types';

export interface GlossApp {
  /** Pass to `runApp` or `createTestApp`. */
  readonly options: AppOptions;
  readonly runtime: GameRuntime;
  screen(): ScreenKind;
}

const isOne = (key: Key, names: readonly string[]): boolean => names.includes(key.base) || names.includes(key.name);

/** GLOSS in a terminal: the screens, the game loop and the keys, as tui app options. */
export function createGlossApp(options: GlossAppOptions): GlossApp {
  const { stores } = options;
  const runtime = new GameRuntime({
    levels: options.levels,
    stores,
    ...(options.dashGhosts ? { dashGhosts: options.dashGhosts } : {}),
    bell: () => {
      if (stores.prefs.get().bell) options.bell?.();
    },
  });
  const game = new SceneView();
  const backdrop = new SceneView();
  const effects = new CameraEffects();
  const scenes = new Map<string, Scene>();
  let screen: Screen =
    options.bench || options.startArea
      ? { kind: 'playing' }
      : { kind: 'boot', started: 0, skippable: stores.save.get().bootSeen };
  let sceneLevel: string | null = null;
  /** Statics not yet collected, rebuilt only when the scene or the sim's collected set changes (the sim keeps one Set until a pickup). */
  const visibleStatics = { scene: null as Scene | null, collected: null as ReadonlySet<string> | null, list: [] as SceneSprite[] };
  /** The sprite list handed to the renderer, refilled each frame. */
  const frameSprites: SceneSprite[] = [];
  const bench = { frames: 0, elapsed: 0, renderTotal: 0, renderWorst: 0, done: false };
  /** Gates of the current level with their barrier sprites, rebuilt only when the level or an exit's lock changes. */
  const gates = { level: null as Level | null, exits: [] as AreaExit[], list: [] as GateLabel[], barriers: [] as SceneSprite[] };
  /** The objective's waypoint, recomputed only when the level, the objective or the orb state changes. */
  const waypoint = {
    level: null as Level | null,
    objective: null as object | null,
    carrying: false,
    target: null as Waypoint | null,
    exits: new Map<string, Waypoint | null>(),
  };
  /** One compass object, refilled each frame. */
  const compass: { -readonly [K in keyof NonNullable<HudProps['compass']>]: NonNullable<HudProps['compass']>[K] } = { arrow: '↑', metres: 0, label: '' };
  /** The Districts list, read from the save once per visit to the screen. */
  let districts: District[] = [];

  if (options.bench) {
    runtime.newGame();
    runtime.input.cruise = true;
  } else if (options.startArea) {
    runtime.freeRoam(options.startArea);
  }

  const sceneFor = (id: string, build: () => Scene): Scene => {
    const cached = scenes.get(id);
    if (cached) return cached;
    const scene = build();
    scenes.set(id, scene);
    return scene;
  };

  const go = (next: Screen): void => {
    screen = next;
  };

  const endBoot = (): void => {
    go(stores.save.get().bootSeen ? { kind: 'title' } : { kind: 'consent' });
  };

  const startPlaying = (how: 'new' | 'continue'): void => {
    if (how === 'new') runtime.newGame();
    else runtime.continueGame();
    effects.reset();
    sceneLevel = null;
    go({ kind: 'playing' });
  };

  const startFreeRoam = (area: AreaId): void => {
    runtime.freeRoam(area);
    effects.reset();
    sceneLevel = null;
    go({ kind: 'playing' });
  };

  const pickTitle = (action: TitleAction): void => {
    if (action === 'continue') startPlaying('continue');
    else if (action === 'new') startPlaying('new');
    else if (action === 'districts') {
      districts = listDistricts(stores.save.get());
      go({ kind: 'districts', highlighted: HUB_AREA_ID });
    }
    else if (action === 'settings') go({ kind: 'settings', from: 'title', row: 0 });
    else options.onQuit();
  };

  const pickPause = (action: PauseAction): void => {
    if (action === 'resume') resume();
    else if (action === 'settings') go({ kind: 'settings', from: 'pause', row: 0 });
    else if (action === 'minimize') runtime.pip('minimize-clicked');
    else {
      runtime.setPaused(false);
      runtime.persist();
      go({ kind: 'title' });
    }
  };

  const pause = (): void => {
    runtime.setPaused(true);
    runtime.persist();
    go({ kind: 'paused' });
  };

  const resume = (): void => {
    runtime.setPaused(false);
    go({ kind: 'playing' });
  };

  const held = (frame: Frame): ((key: string) => boolean) =>
    options.bench ? (key) => (BENCH_HELD as readonly string[]).includes(key) : (key) => frame.held(key);

  const refreshGates = (level: Level): void => {
    let stale = gates.level !== level;
    for (let i = 0; !stale && i < gates.list.length; i++) {
      const gate = gates.list[i];
      if (gate && gate.locked === runtime.session.isUnlocked(gate.exit.target)) stale = true;
    }
    if (!stale) return;
    if (gates.level !== level) gates.exits = areaExits(level);
    gates.level = level;
    gates.list = gates.exits.map((exit) => ({ exit, locked: !runtime.session.isUnlocked(exit.target) }));
    gates.barriers = gates.list.flatMap((g) =>
      g.locked ? [{ id: `barrier:${g.exit.id}`, kind: 'barrier' as const, x: g.exit.x, y: g.exit.floor, z: g.exit.z }] : [],
    );
  };

  /** The compass target: the cached objective waypoint, else the nearest exit's (cached per exit). Expects `refreshGates` ran for `level`. */
  const waypointFor = (level: Level, task: ReturnType<GameRuntime['task']>, carrying: boolean, player: readonly [number, number, number]): Waypoint | null => {
    const objective = task?.objective ?? null;
    if (waypoint.level !== level || waypoint.objective !== objective || waypoint.carrying !== carrying) {
      if (waypoint.level !== level) waypoint.exits.clear();
      waypoint.level = level;
      waypoint.objective = objective;
      waypoint.carrying = carrying;
      waypoint.target = objectiveWaypoint(level, task, carrying, gates.exits);
    }
    if (waypoint.target) return waypoint.target;
    const nearest = nearestExit(gates.exits, player);
    if (!nearest) return null;
    if (!waypoint.exits.has(nearest.target)) waypoint.exits.set(nearest.target, exitWaypoint(level, nearest.target, gates.exits));
    return waypoint.exits.get(nearest.target) ?? null;
  };

  /** Advance and draw the game: playing moves the world, paused only redraws it. */
  const drawGame = (frame: Frame, seconds: number, playing: boolean): void => {
    const settings = stores.settings.get();
    const prefs = stores.prefs.get();
    const motion = settings.accessibility.motionEffects;
    frame.mouse = playing && prefs.mouseSteer;
    runtime.frame(
      held(frame),
      seconds,
      {
        turnRate: prefs.turnRate,
        pitchRateScale: prefs.pitchRateScale,
        invertPitch: settings.input.invertY,
        mouseSteer: prefs.mouseSteer ? mouseStick(frame.pointer.x, frame.rect.columns) : 0,
      },
      playing,
    );
    const sim = runtime.sim;
    const snap = runtime.snapshot();
    if (!sim || !snap) return;
    if (sceneLevel !== sim.level.id) {
      game.renderer.setScene(sceneFor(sim.level.id, () => buildScene(sim.level)));
      sceneLevel = sim.level.id;
    }
    effects.update(snap.player.speed, seconds, motion);
    const scene = scenes.get(sim.level.id) ?? null;
    if (visibleStatics.scene !== scene || visibleStatics.collected !== snap.collected) {
      visibleStatics.scene = scene;
      visibleStatics.collected = snap.collected;
      visibleStatics.list = (scene?.statics ?? []).filter((s) => !snap.collected.has(s.id));
    }
    frameSprites.length = 0;
    for (const sprite of visibleStatics.list) frameSprites.push(sprite);
    for (const sprite of movingSprites(snap, runtime.alpha)) frameSprites.push(sprite);
    refreshGates(sim.level);
    for (const sprite of gates.barriers) frameSprites.push(sprite);
    game.draw(
      frame,
      frame.rect,
      {
        camera: cameraPose(snap, runtime.alpha, runtime.input.yaw, runtime.input.pitch, settings.graphics.fov + effects.fovKick, motion),
        gloss: glossSampler(snap.glossField),
        sprites: frameSprites,
        speedFactor: effects.speedFactor,
        strikes: snap.strikes,
        time: runtime.clock,
        reducedMotion: !motion,
      },
      settings.graphics.renderScale,
      true,
    );
    drawGateLabels(frame, frame.rect, game, gates.list);
    const task = runtime.task();
    const target = waypointFor(sim.level, task, snap.carryingOrb !== null, snap.player.position);
    if (target) {
      bearingTo(snap.player.position, runtime.input.yaw, target, compass);
      compass.label = target.label;
    }
    const card = runtime.titleCard();
    drawHud(frame, {
      snapshot: snap,
      objective: task?.quest.title ?? null,
      freeRoam: runtime.mode === 'free-roam',
      titleCard: card ? { name: districtName(card.area), blurb: DISTRICT_BLURBS[card.area] } : null,
      compass: target ? compass : null,
      toasts: runtime.toasts,
      interact: runtime.session.dialogue() ? null : runtime.session.nearbyInteractable(),
      cruise: runtime.input.cruise,
      fps: options.showFps || options.bench ? frame.fps : 0,
    });
    const dialogue = runtime.dialogue();
    if (dialogue) drawDialogue(frame, { view: dialogue, onChoose: (option) => void runtime.choose(option) });
  };

  /** The title backdrop: the hub, glossy, slowly turning. */
  const drawBackdrop = (frame: Frame): void => {
    if (!options.levels.has(HUB_AREA_ID)) return;
    const level = options.levels.get(HUB_AREA_ID);
    const scene = sceneFor(`backdrop:${HUB_AREA_ID}`, () => buildScene(level));
    backdrop.renderer.setScene(scene);
    const spawn = level.entities.find((e) => e.type === 'spawn');
    const B = SCENE_VIEW_CONFIG.backdrop;
    const [x, y, z] = spawn?.position ?? [0, 0, 0];
    backdrop.draw(
      frame,
      frame.rect,
      {
        camera: { x, y: y + B.eyeLift, z, yaw: (frame.time / 1000) * B.orbitDegreesPerSecond, pitch: B.pitch, fov: B.fov },
        gloss: ALL_GLOSSY,
        sprites: scene.statics,
        speedFactor: 0,
        strikes: 0,
        time: frame.time / 1000,
        reducedMotion: true,
      },
      stores.settings.get().graphics.renderScale,
      false,
    );
  };

  const benchFrame = (frame: Frame, seconds: number): void => {
    const run = options.bench;
    if (!run || bench.done) return;
    bench.frames++;
    bench.elapsed += seconds;
    bench.renderTotal += game.lastRenderMs;
    bench.renderWorst = Math.max(bench.renderWorst, game.lastRenderMs);
    if (bench.elapsed < run.seconds) return;
    bench.done = true;
    const result: BenchResult = {
      seconds: bench.elapsed,
      frames: bench.frames,
      appFps: bench.frames / bench.elapsed,
      terminalFps: frame.fps,
      renderMsAverage: bench.renderTotal / bench.frames,
      renderMsWorst: bench.renderWorst,
      columns: frame.rect.columns,
      rows: frame.rect.rows,
    };
    run.onDone(result);
  };

  const view = (frame: Frame): void => {
    const seconds = frame.delta / 1000;
    switch (screen.kind) {
      case 'boot': {
        const started = screen.started || frame.time || 1;
        if (!screen.started) screen = { ...screen, started };
        const elapsed = (frame.time - started) / 1000;
        if (elapsed >= bootSeconds()) {
          endBoot();
          view(frame);
          return;
        }
        drawBoot(frame, { elapsed, skippable: screen.skippable });
        return;
      }
      case 'consent':
        drawConsent(frame, {
          onAllow: () => {
            runtime.markBootSeen();
            go({ kind: 'title' });
          },
        });
        return;
      case 'title': {
        drawBackdrop(frame);
        const items = TITLE_ITEMS.filter((item) => item.value !== 'continue' || runtime.canContinue);
        drawMenu(frame, { id: 'title', title: MENU_TEXT.title, lines: [MENU_TEXT.subtitle], items, hint: MENU_TEXT.hint, onPick: pickTitle });
        return;
      }
      case 'districts': {
        drawBackdrop(frame);
        const current = screen;
        drawDistricts(frame, {
          districts,
          highlighted: current.highlighted,
          onHighlight: (area) => go({ ...current, highlighted: area }),
          onPick: startFreeRoam,
        });
        return;
      }
      case 'settings':
        if (screen.from === 'pause') drawGame(frame, seconds, false);
        else drawBackdrop(frame);
        drawSettings(frame, { model: { settings: stores.settings.get(), prefs: stores.prefs.get() }, row: screen.row });
        return;
      case 'playing':
        drawGame(frame, seconds, true);
        benchFrame(frame, seconds);
        if (runtime.endingReached && !runtime.session.dialogue()) go({ kind: 'credits' });
        return;
      case 'paused':
        drawGame(frame, seconds, false);
        drawMenu(frame, { id: 'pause', title: MENU_TEXT.pause, items: PAUSE_ITEMS, hint: MENU_TEXT.pauseHint, onPick: pickPause });
        return;
      case 'credits':
        drawGame(frame, seconds, false);
        drawCredits(frame, { ending: runtime.session.ending });
        return;
    }
  };

  const settingsKeys = (key: Key, current: Extract<Screen, { kind: 'settings' }>): boolean => {
    const count = SETTINGS_ROW_IDS.length;
    if (isOne(key, APP_KEYS.back)) {
      go(current.from === 'pause' ? { kind: 'paused' } : { kind: 'title' });
      return true;
    }
    if (key.name === APP_KEYS.up || key.name === APP_KEYS.down) {
      const row = (current.row + (key.name === APP_KEYS.up ? count - 1 : 1)) % count;
      go({ ...current, row });
      return true;
    }
    const id = SETTINGS_ROW_IDS[current.row];
    if (id && (key.name === APP_KEYS.left || key.name === APP_KEYS.right || key.name === 'enter' || key.base === 'space')) {
      adjustRow(id, key.name === APP_KEYS.left ? -1 : 1, stores);
      return true;
    }
    return false;
  };

  const keys = (key: Key): boolean => {
    if (key.event === 'release') return false;
    switch (screen.kind) {
      case 'boot':
        if (screen.skippable) endBoot();
        return true;
      case 'settings':
        return settingsKeys(key, screen);
      case 'districts':
        if (isOne(key, APP_KEYS.back)) {
          go({ kind: 'title' });
          return true;
        }
        return false;
      case 'playing': {
        const dialogue = runtime.dialogue();
        if (dialogue && !dialogue.choice && isOne(key, APP_KEYS.advance) && key.event !== 'repeat') {
          runtime.advanceDialogue();
          return true;
        }
        if (key.name === APP_KEYS.pause) {
          pause();
          return true;
        }
        if (key.base === APP_KEYS.cruise && key.alone) {
          runtime.input.cruise = !runtime.input.cruise;
          return true;
        }
        if (key.base === APP_KEYS.respawn && key.alone && !dialogue) {
          runtime.respawn();
          return true;
        }
        return false;
      }
      case 'paused':
        if (key.name === APP_KEYS.pause) {
          resume();
          return true;
        }
        return false;
      case 'credits':
        if (isOne(key, ['enter', 'escape'])) {
          runtime.setPaused(false);
          go({ kind: 'title' });
          return true;
        }
        return false;
      default:
        return false;
    }
  };

  return {
    options: { view, keys, fps: APP_FPS, heldKeys: true, theme: UI_THEME, surfaces: false },
    runtime,
    screen: () => screen.kind,
  };
}
