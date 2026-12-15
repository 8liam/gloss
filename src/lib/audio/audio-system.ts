import type { AreaId, AudioSettings, CharacterId, GameEvent, SimSnapshot, Vec3Tuple } from '../contracts';
import { AUDIO_DEFAULTS, MIX_EPSILON, RESTORE_MILESTONE_STEP, SCHEDULE_LEAD, SPATIAL_ONE_SHOT_LIFETIME } from './audio.config';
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

  const playSfx = (id: SfxId, options: SfxOptions = {}): void => {
    const g = graph;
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
    setTimeout(() => panner.disconnect(), SPATIAL_ONE_SHOT_LIFETIME * 1000);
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
      return graph !== null;
    },
    unlock() {
      if (graph) return graph.ctx.resume();
      unlocking ??= (async () => {
        const g = build();
        graph = g;
        await g.ctx.resume();
        if (musicEnabled) g.score.start();
        setPaused(paused);
      })();
      return unlocking;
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
      const g = graph;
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
          const id = SOUND_LOOKUP.get(event.soundId);
          if (id) playSfx(id, event.position ? { position: event.position } : {});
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
      if (!graph) return;
      if (enabled) graph.score.start();
      else graph.score.stop();
    },
    setVolumes(next) {
      settings = next;
      graph?.buses.setVolumes(next);
    },
    playUi(id: UiSoundId) {
      if (graph) UI_SOUNDS[id](graph.ctx, graph.buses.ui, now(graph), 1);
    },
    playSfx,
    playChime() {
      if (graph) playChime(graph.ctx, graph.buses.ui, now(graph));
    },
    blip(characterId: CharacterId, text: string, position?: Vec3Tuple) {
      const g = graph;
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
      const lifetime = line.endTime - g.ctx.currentTime + SPATIAL_ONE_SHOT_LIFETIME;
      setTimeout(() => panner.disconnect(), lifetime * 1000);
    },
    setListener(position, yaw, pitch) {
      externalListener = true;
      if (graph) setListenerPose(graph.ctx, sourceToMetres(position), yaw, pitch);
    },
    dispose() {
      const g = graph;
      graph = null;
      unlocking = null;
      if (!g) return;
      line?.stop();
      g.score.dispose();
      g.ambience.dispose();
      for (const hum of g.hums.values()) hum.dispose();
      g.buses.dispose();
      void g.ctx.close();
    },
  };
  return system;
}
