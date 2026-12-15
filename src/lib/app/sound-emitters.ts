import { resolveSound } from '../assets';
import type { SfxId } from '../audio';
import type { Level, Vec3Tuple } from '../contracts';
import { SOUND_EMITTERS } from './app.config';

export interface EmitterHit {
  readonly sfx: SfxId;
  readonly position: Vec3Tuple;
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
    this.emitters = level.entities.flatMap((e) =>
      e.type === 'sound'
        ? [{ sfx: resolveSound(e.soundId).id, position: e.position, radiusSq: e.radius * e.radius, inside: false, lastPlayed: -Infinity }]
        : [],
    );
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
