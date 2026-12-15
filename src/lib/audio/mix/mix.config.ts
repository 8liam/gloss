import type { StemId } from '../score/score.types';

/** Speed (u/s) at which the score is at rest, and where speed stops adding layers. */
export const SPEED_REST = 0;
export const SPEED_FULL = 700;

export interface StemCurve {
  /** Gain with no speed and no gloss. */
  readonly base: number;
  readonly speedWeight: number;
  /** Speed (0..1 normalised) where this stem starts to enter. */
  readonly speedStart: number;
  readonly glossWeight: number;
  readonly glossStart: number;
  /** Final gain scale so stems sit together. */
  readonly level: number;
}

/**
 * Pads are always there. Bells come with gloss, the beat and bass with
 * speed, the lead once you are both fast and glossy.
 */
export const STEM_CURVES = {
  pad: { base: 0.7, speedWeight: 0.1, speedStart: 0, glossWeight: 0.2, glossStart: 0, level: 0.5 },
  bells: { base: 0.1, speedWeight: 0.25, speedStart: 0.1, glossWeight: 0.65, glossStart: 0.15, level: 0.42 },
  beat: { base: 0, speedWeight: 0.8, speedStart: 0.3, glossWeight: 0.2, glossStart: 0.4, level: 0.55 },
  bass: { base: 0.15, speedWeight: 0.65, speedStart: 0.15, glossWeight: 0.2, glossStart: 0.2, level: 0.6 },
  lead: { base: 0, speedWeight: 0.45, speedStart: 0.35, glossWeight: 0.55, glossStart: 0.5, level: 0.38 },
} as const satisfies Record<StemId, StemCurve>;

/** How flatness is derived from the sim: area restoration and the gloss under the player. */
export const FLATNESS_WEIGHTS = { restored: 0.5, localGloss: 0.5 } as const;
export const RESTORED_PERCENT_MAX = 100;
