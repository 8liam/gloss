import { resolveSound } from '../assets';
import type { SfxId } from '../audio';
import type { Level, Vec3Tuple } from '../contracts';
import { SOUND_EMITTERS } from './app.config';

export interface EmitterHit {
  readonly sfx: SfxId;
  readonly position: Vec3Tuple;
}

/** Unknown level sound ids already reported, so each logs once per page. */
const reportedUnknown = new Set<string>();

/** Dev builds only: tsx and vitest may run without Vite's `import.meta.env`. */
const isDev = (): boolean => import.meta.env?.DEV === true;

/** Log an unknown level `soundId` once, in dev builds. It still plays the fallback sound. */
export function reportUnknownSound(soundId: string, log: (message: string) => void = (m) => console.warn(m), dev: boolean = isDev()): void {
  if (!dev || reportedUnknown.has(soundId)) return;
  reportedUnknown.add(soundId);
  log(`[audio] unknown level sound "${soundId}", playing the fallback`);
}

interface Emitter {
  readonly sfx: SfxId;
  readonly position: Vec3Tuple;
  readonly radiusSq: number;
  inside: boolean;
  lastPlayed: number;
}

/**
 * Level `sound` entities as spatial one-shots: each plays its catalogue sound
 * when the player walks into its radius, at most once per cooldown.
 */
export class SoundEmitters {
  private readonly emitters: Emitter[];

  constructor(level: Level, private readonly cooldownSeconds: number = SOUND_EMITTERS.cooldownSeconds) {
    this.emitters = level.entities.flatMap((e) => {
      if (e.type !== 'sound') return [];
      const sound = resolveSound(e.soundId);
      if (!sound.known) reportUnknownSound(e.soundId);
      return [{ sfx: sound.id, position: e.position, radiusSq: e.radius * e.radius, inside: false, lastPlayed: -Infinity }];
    });
  }

  /** Sounds to start now, for a player at `position` (Source units) at time `seconds`. */
  update(position: Vec3Tuple, seconds: number): EmitterHit[] {
    const hits: EmitterHit[] = [];
    for (const e of this.emitters) {
      const dx = position[0] - e.position[0];
      const dy = position[1] - e.position[1];
      const dz = position[2] - e.position[2];
      const inside = dx * dx + dy * dy + dz * dz <= e.radiusSq;
      if (inside && !e.inside && seconds - e.lastPlayed >= this.cooldownSeconds) {
        e.lastPlayed = seconds;
        hits.push({ sfx: e.sfx, position: e.position });
      }
      e.inside = inside;
    }
    return hits;
  }
}
