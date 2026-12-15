export { M_YAW as DEGREES_PER_COUNT, PITCH_CLAMP } from '@unsurf/cs-movement';

/** Raw mouse spike filter, same shape as the library's: drop isolated huge deltas. */
export const MOUSE_SPIKE_FILTER = {
  /** Counts; a delta above this and far out of line with the previous one is dropped. */
  spike: 350,
  spikeRatio: 8,
  spikeSlack: 100,
  /** Counts; always dropped. */
  hardLimit: 1200,
} as const;

/** Wheel jump: one jump per wheel notch, held for this many sampled frames. */
export const WHEEL_JUMP_FRAMES = 1;
