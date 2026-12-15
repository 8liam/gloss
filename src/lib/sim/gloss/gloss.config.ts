import { RUN_SPEED } from '@unsurf/cs-movement';

/**
 * Gloss meter tuning (0..1). Speed fills it, stopping drains it hardest.
 * Rates are per second unless named otherwise.
 */
export const GLOSS_METER = {
  /** Speed above this fills the meter. */
  fillSpeed: RUN_SPEED,
  /** Speed above fillSpeed at which the speed fill reaches its full rate. */
  fillSpeedRange: 250,
  speedFillRate: 0.35,
  /** Flat bonus per chained hop (chain >= 2), scaled up to chainBonusCap hops. */
  chainHopBonus: 0.012,
  chainBonusCap: 8,
  surfFillRate: 0.25,
  cleanLandingBonus: 0.02,
  /** Between slowSpeed and fillSpeed the meter decays gently. */
  cruiseDrainRate: 0.04,
  /** Below this the meter drains fast. */
  slowSpeed: 160,
  slowDrainRate: 0.25,
  /** Below this the player counts as stopped: the worst thing to do. */
  stopSpeed: 30,
  stopDrainRate: 0.6,
  /** gloss/changed fires when the meter has moved this much since the last event. */
  eventStep: 0.05,
  /** Share of the meter kept after a respawn. */
  respawnKeep: 0.5,
} as const;

/** Gloss-field painting. Radii in units, rates per second. */
export const GLOSS_PAINT = {
  /** The meter must be above this to paint. */
  meterThreshold: 0.25,
  minRadius: 48,
  maxRadius: 256,
  /** Gloss added per second at the brush centre. Falls off linearly to the edge. */
  rate: 6,
  /** A flat cell counts as restored at or above this value. */
  restoreThreshold: 0.75,
  /** area/restored fires once at each of these percentages. */
  milestones: [25, 50, 75, 100],
} as const;

/** restoredPercent reads 100 once this share of the paintable flat cells is restored. */
export const RESTORE_COMPLETE_RATIO = 0.95;

/** Paintable-mask build: one downward point trace per initially flat cell. Units. */
export const GLOSS_MASK = {
  /** Traces start this far above the highest solid brush. */
  traceTopMargin: 1,
  /** Brushes are bucketed into XZ squares this wide, so each trace only tests nearby brushes. */
  bucketSize: 512,
} as const;
