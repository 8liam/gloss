export const CAMERA_CONFIG = {
  /** Metres. */
  near: 0.05,
  far: 6000,
  fovKick: {
    /** Horizontal speed in u/s where the kick starts and peaks. */
    minSpeed: 320,
    maxSpeed: 1300,
    maxDegrees: 12,
    /** Exponential smoothing rate per second. */
    response: 4,
  },
  landing: {
    /** Fall speed in u/s that produces the full dip. */
    fullFallSpeed: 900,
    /** Metres at full dip. */
    maxDip: 0.18,
    stiffness: 70,
    damping: 11,
    /** Fraction of maxDip * stiffness applied as downward velocity on landing. */
    kick: 0.15,
  },
  /** Speed factor (0..1) used by chromatic aberration and speed lines. */
  speedFactor: { minSpeed: 420, maxSpeed: 1400, response: 5 },
} as const;

export const SPEED_LINES_CONFIG = {
  /** Speed factor where lines start to appear. */
  threshold: 0.35,
  /** Camera-space tube the bubbles stream through, metres. */
  innerRadius: 0.9,
  outerRadius: 2.6,
  length: 14,
  /** Metres per second at full speed factor. */
  streamSpeed: 46,
  radius: 0.025,
  stretch: 9,
  color: 0xeaffff,
  seed: 23,
} as const;
