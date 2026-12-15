/** Synth defaults. Times in seconds, gains 0..1. */

export interface Adsr {
  readonly attack: number;
  readonly decay: number;
  readonly sustain: number;
  readonly release: number;
}

/** Shortest ramp, so envelopes never click. */
export const MIN_RAMP = 0.004;
/** Exponential ramps cannot reach zero. */
export const SILENCE = 0.0001;
/** Seconds of noise in the shared noise buffer. */
export const NOISE_SECONDS = 2;
export const NOISE_SEED = 90210;
/** Default filter resonance (Q) for tones and noise. */
export const DEFAULT_Q = 0.7;
/** Noise start offset per second of context time, so overlapping hits read different parts of the buffer. */
export const NOISE_OFFSET_RATE = 7.3;

/** Two-operator FM bell shape. */
export const FM_BELL = {
  /** The modulation index falls to this fraction of its strike value... */
  indexFloor: 0.05,
  /** ...by this fraction of the bell's decay. */
  indexDecayFraction: 0.5,
} as const;

export const REVERB = {
  seconds: 3.2,
  decay: 2.6,
  seed: 1337,
  /** Pre-delay before the tail starts. */
  preDelay: 0.02,
  /** Lowpass on the tail, so it sounds like a big soft room, not a tin can. */
  damping: 5200,
} as const;

/** Feedback delay used as a shimmer on bells. */
export const ECHO = {
  time: 0.375,
  feedback: 0.32,
  wet: 0.18,
  damping: 3500,
} as const;

export const ENVELOPES = {
  pluck: { attack: 0.003, decay: 0.25, sustain: 0, release: 0.12 },
  pad: { attack: 0.6, decay: 0.4, sustain: 0.8, release: 1.2 },
  lead: { attack: 0.03, decay: 0.15, sustain: 0.65, release: 0.18 },
  bass: { attack: 0.006, decay: 0.18, sustain: 0.55, release: 0.08 },
  blip: { attack: 0.004, decay: 0.03, sustain: 0.6, release: 0.025 },
  sine: { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.15 },
} as const satisfies Record<string, Adsr>;
