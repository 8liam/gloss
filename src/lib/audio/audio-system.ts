import type { AreaId, AudioSettings, CharacterId, GameEvent, SimSnapshot, Vec3Tuple } from '../contracts';
import { resolveSound } from '../assets';
import {
  AUDIO_DEFAULTS,
  MIX_EPSILON,
  RESTORE_MILESTONE_STEP,
  RESUME_GESTURE_EVENTS,
  SCHEDULE_LEAD,
  SPATIAL_ONE_SHOT_TAIL,
} from './audio.config';
import type { AudioSystem, SfxOptions } from './audio.types';
import { playBlipLine, type BlipLine } from './blip/blip-player';
import { createBuses, type Buses } from './buses/buses';
import { playChime } from './chime/chime';
import { flatnessFrom, normaliseSpeed, sampleGlossField } from './mix/mix';
import { createScore, type Score } from './score/score';
import { createAmbience, type Ambience } from './sfx/ambience';
import { createFlattenerHum, type FlattenerHum } from './sfx/flattener-hum';
import { SFX, UI_SOUNDS } from './sfx/sfx';
import { LANDING, SFX_IDS, SOUND_ALIASES, type SfxId, type UiSoundId } from './sfx/sfx.config';
import { createPanner, setListenerPose, setPannerPosition, sourceToMetres } from './spatial/spatial';
import { createReverb } from './synth/effects';
import { runAt, scheduledEnd } from './synth/voices';

interface Graph {
  readonly ctx: AudioContext;
  readonly buses: Buses;
  readonly score: Score;
  readonly ambience: Ambience;
  readonly hums: Map<string, FlattenerHum>;
}

const SOUND_LOOKUP: ReadonlyMap<string, SfxId> = new Map<string, SfxId>([
  ...SFX_IDS.map((id) => [id, id] as const),
  ...Object.entries(SOUND_ALIASES),
]);

/**
 * GLOSS audio. Nothing touches Web Audio until unlock(), so this module is
 * safe to import (and to construct) in Node.
 */
export function createAudioSystem(initialSettings: AudioSettings): AudioSystem {
  let settings = initialSettings;
  let graph: Graph | null = null;
  let unlocking: Promise<void> | null = null;
  let area: AreaId = AUDIO_DEFAULTS.area;
  let flatnessOverride: number | null = null;
  let musicEnabled = true;
  let externalListener = false;
  let paused = false;
  let lastMix = { speed: -1, gloss: -1, flatness: -1 };
  let lastRestoreMilestone = 0;
  let line: BlipLine | null = null;
  let hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
  let gestureArmed = false;

  const ignore = (): void => undefined;

  /** The graph, only while its context is actually producing sound. Everything audible goes through here. */
  const live = (): Graph | null => (graph !== null && graph.ctx.state === 'running' ? graph : null);

  const now = (g: Graph): number => g.ctx.currentTime + SCHEDULE_LEAD;

  const build = (): Graph => {
    const Ctor = globalThis.AudioContext;
    if (typeof Ctor !== 'function') throw new Error('Web Audio is not available in this environment.');
    const ctx = new Ctor({ latencyHint: AUDIO_DEFAULTS.latencyHint });
    const buses = createBuses(ctx, ctx.destination, settings);
    const reverb = createReverb(ctx);
    reverb.output.connect(buses.musicDuck);
    const score = createScore(ctx, buses.musicDuck, reverb.input, area);
    const ambience = createAmbience(ctx, buses.ambience, buses.sfx, area);
    return { ctx, buses, score, ambience, hums: new Map() };
  };

  const applyMix = (g: Graph, speed: number, gloss: number, flatness: number): void => {
    if (Math.abs(speed - lastMix.speed) >= MIX_EPSILON.speed || Math.abs(gloss - lastMix.gloss) >= MIX_EPSILON.gloss) {
      g.score.setMix({ speed, gloss });
      lastMix = { ...lastMix, speed, gloss };
    }
    if (Math.abs(flatness - lastMix.flatness) >= MIX_EPSILON.flatness) {
      g.score.setFlatness(flatness);
      lastMix = { ...lastMix, flatness };
    }
  };

  /** Music runs only while the page is visible and the context is running. */
  const syncScore = (g: Graph): void => {
    const shouldPlay = musicEnabled && !hidden && g.ctx.state === 'running';
    if (shouldPlay && !g.score.running) g.score.start();
    else if (!shouldPlay && g.score.running) g.score.stop();
  };

  const resumeContext = (g: Graph): Promise<void> => g.ctx.resume();

  const onGesture = (): void => {
    const g = graph;
    if (g && g.ctx.state !== 'running') void resumeContext(g).catch(ignore);
  };

  const armGestureResume = (arm: boolean): void => {
    if (typeof document === 'undefined' || arm === gestureArmed) return;
    gestureArmed = arm;
    for (const type of RESUME_GESTURE_EVENTS) {
      if (arm) document.addEventListener(type, onGesture, { passive: true });
      else document.removeEventListener(type, onGesture);
    }
  };

  const onStateChange = (g: Graph): void => {
    if (graph !== g) return;
    const { state } = g.ctx;
    armGestureResume(state !== 'running' && state !== 'closed');
    if (state === 'running') setPaused(paused);
    syncScore(g);
  };

  const onVisibility = (): void => {
    hidden = document.visibilityState === 'hidden';
    const g = graph;
    if (!g) return;
    syncScore(g);
    if (!hidden && g.ctx.state !== 'running') void resumeContext(g).catch(ignore);
  };

  const teardown = (g: Graph): void => {
    if (graph === g) graph = null;
    g.ctx.onstatechange = null;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
    armGestureResume(false);
    line?.stop();
    line = null;
    g.score.dispose();
    g.ambience.dispose();
    for (const hum of g.hums.values()) hum.dispose();
    g.hums.clear();
    g.buses.dispose();
    void g.ctx.close().catch(ignore);
  };

  /** Disconnect a one-shot's panner once its last sound has ended. */
  const releasePanner = (g: Graph, panner: PannerNode, endTime: number): void => {
    runAt(g.ctx, endTime + SPATIAL_ONE_SHOT_TAIL, () => panner.disconnect());
  };

  const startGraph = async (): Promise<void> => {
    const g = build();
    graph = g;
    g.ctx.onstatechange = () => onStateChange(g);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
    try {
      await g.ctx.resume();
    } catch (error) {
      // Closed by dispose() mid-resume: nothing to report. Otherwise clean up and let the caller retry.
      if (graph !== g) return;
      teardown(g);
      throw error;
    }
    // dispose() may have run while resume() was pending.
    if (graph !== g) return;
    onStateChange(g);
  };

  const playSfx = (id: SfxId, options: SfxOptions = {}): void => {
    const g = live();
    if (!g) return;
    const intensity = options.intensity ?? 1;
    if (!options.position) {
      SFX[id](g.ctx, g.buses.sfx, now(g), intensity);
      return;
    }
    const panner = createPanner(g.ctx);
    setPannerPosition(g.ctx, panner, options.position, false);
    panner.connect(g.buses.sfx);
    SFX[id](g.ctx, panner, now(g), intensity);
    releasePanner(g, panner, scheduledEnd(panner));
  };

  const syncFlatteners = (g: Graph, snapshot: SimSnapshot): void => {
    const seen = new Set<string>();
    for (const f of snapshot.flatteners) {
      seen.add(f.id);
      const existing = g.hums.get(f.id);
      const hum = existing ?? createFlattenerHum(g.ctx, g.buses.sfx, f.position);
      if (!existing) g.hums.set(f.id, hum);
      hum.setPosition(f.position);
      hum.setHunting(f.hunting);
    }
    for (const [id, hum] of g.hums) {
      if (seen.has(id)) continue;
      hum.dispose();
      g.hums.delete(id);
    }
  };

  const setPaused = (value: boolean): void => {
    paused = value;
    graph?.buses.setPaused(value);
    graph?.ambience.setPaused(value);
  };

  const system: AudioSystem = {
    get unlocked() {
      return live() !== null;
    },
    unlock() {
      if (graph) return resumeContext(graph);
      if (unlocking) return unlocking;
      const attempt = startGraph();
      unlocking = attempt;
      // A failed attempt must not stay cached, or every later unlock() would replay the rejection.
      attempt.catch(() => {
        if (unlocking === attempt) unlocking = null;
      });
      return attempt;
    },
    setArea(next) {
      if (next === area) return;
      area = next;
      lastRestoreMilestone = 0;
      graph?.score.setArea(next);
      graph?.ambience.setArea(next);
    },
    update(snapshot, dt) {
      if (snapshot.area !== area) system.setArea(snapshot.area);
      if (snapshot.paused !== paused) setPaused(snapshot.paused);
      const g = live();
      if (!g) return;
      const { player } = snapshot;
      const auto = flatnessFrom(
        snapshot.restoredPercent,
        sampleGlossField(snapshot.glossField, player.position[0], player.position[2]),
      );
      applyMix(g, player.speed, snapshot.glossMeter, flatnessOverride ?? auto);
      g.ambience.update(player.speed, dt);
      if (!externalListener) {
        const eye: Vec3Tuple = [player.position[0], player.position[1] + player.eyeHeight, player.position[2]];
        setListenerPose(g.ctx, sourceToMetres(eye), player.yaw, player.pitch);
      }
      syncFlatteners(g, snapshot);
    },
    handleEvent(event: GameEvent) {
      switch (event.type) {
        case 'area/entered':
          system.setArea(event.area);
          return;
        case 'area/restored': {
          const milestone = Math.floor(event.percent / RESTORE_MILESTONE_STEP);
          if (milestone > lastRestoreMilestone) playSfx('restore-bloom');
          lastRestoreMilestone = Math.max(lastRestoreMilestone, milestone);
          return;
        }
        case 'player/jumped':
          playSfx('jump', { intensity: normaliseSpeed(event.speed) });
          return;
        case 'player/landed':
          if (event.fallSpeed >= LANDING.minFallSpeed || event.speed >= LANDING.minSpeed) {
            playSfx('glass-chime', { intensity: normaliseSpeed(event.speed) });
          }
          return;
        case 'checkpoint/reached':
          playSfx('checkpoint');
          return;
        case 'flattener/hunting':
          playSfx('flattener-alert');
          return;
        case 'flattener/touched':
          playSfx(event.strike === 1 ? 'strike-1' : 'strike-2');
          return;
        case 'orb/picked-up':
          playSfx('orb-pickup');
          return;
        case 'orb/delivered':
          playSfx('orb-delivery');
          return;
        case 'collectible/found':
          playSfx('collectible');
          return;
        case 'route/finished':
          playSfx('route-finish');
          return;
        case 'quest/completed':
          playSfx('quest-complete');
          return;
        case 'dialogue/line':
          system.blip(event.speaker, event.text);
          return;
        case 'dialogue/ended':
          line?.stop();
          line = null;
          return;
        case 'sound/play': {
          const id = SOUND_LOOKUP.get(event.soundId) ?? resolveSound(event.soundId).id;
          playSfx(id, event.position ? { position: event.position } : {});
          return;
        }
        case 'game/paused':
          setPaused(event.paused);
          return;
        case 'area/exited':
        case 'player/surf-start':
        case 'player/surf-end':
        case 'player/respawned':
        case 'gloss/changed':
        case 'trigger/entered':
        case 'interact':
        case 'flattener/lost':
        case 'route/started':
        case 'quest/started':
        case 'quest/progress':
        case 'choice/made':
        case 'ending/reached':
        case 'settings/changed':
          return;
        default: {
          const unhandled: never = event;
          throw new Error(`Unhandled game event ${JSON.stringify(unhandled)}`);
        }
      }
    },
    setFlatness(flatness) {
      flatnessOverride = flatness === null ? null : Math.min(1, Math.max(0, flatness));
      if (graph && flatnessOverride !== null) applyMix(graph, Math.max(0, lastMix.speed), Math.max(0, lastMix.gloss), flatnessOverride);
    },
    setMix(speed, gloss) {
      if (graph) applyMix(graph, speed, gloss, flatnessOverride ?? Math.max(0, lastMix.flatness));
    },
    setMusicEnabled(enabled) {
      musicEnabled = enabled;
      if (graph) syncScore(graph);
    },
    setVolumes(next) {
      settings = next;
      graph?.buses.setVolumes(next);
    },
    playUi(id: UiSoundId) {
      const g = live();
      if (g) UI_SOUNDS[id](g.ctx, g.buses.ui, now(g), 1);
    },
    playSfx,
    playChime() {
      const g = live();
      if (g) playChime(g.ctx, g.buses.ui, now(g));
    },
    blip(characterId: CharacterId, text: string, position?: Vec3Tuple) {
      const g = live();
      if (!g) return;
      line?.stop();
      if (!position) {
        line = playBlipLine(g.ctx, g.buses.sfx, characterId, text, now(g));
        return;
      }
      const panner = createPanner(g.ctx);
      setPannerPosition(g.ctx, panner, position, false);
      panner.connect(g.buses.sfx);
      line = playBlipLine(g.ctx, panner, characterId, text, now(g));
      releasePanner(g, panner, line.endTime);
    },
    setListener(position, yaw, pitch) {
      externalListener = true;
      if (graph) setListenerPose(graph.ctx, sourceToMetres(position), yaw, pitch);
    },
    dispose() {
      const g = graph;
      unlocking = null;
      if (g) teardown(g);
    },
  };
  return system;
}
