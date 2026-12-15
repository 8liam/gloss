/**
 * Skyrail Heights tuning. Pars are seconds, speeds u/s, distances Source units.
 * Story pars (bubble trail, relay, antenna, turbine line, vents) must match
 * DESIGN.md "Level contracts"; the level-contract test checks them.
 */
export const SKYRAIL_PARS = {
  /** Main run, `main-skyrail-run`. */
  bubbleTrail: 120,
  /** `sh-rooftop-relay` delivery. */
  rooftopRelay: 55,
  /** `sh-antenna-boost` delivery (orb `sh-antenna-orb`). */
  antennaOrb: 70,
  /** `sh-wallpaper-turbine-sunset` gate route. */
  turbineSunsetLine: 45,
  /** `sh-gadget-mood-meter` gate route. */
  moodMeterVents: 20,
  /** `sh-trial-maglev-sprint` quest par. Set by the level. */
  maglevSprint: 12,
} as const;

/** Dash's recorded time on the maglev sprint. Tighter than the quest par: beating it is the quest. */
export const DASH_MAGLEV_GHOST_SECONDS = 9;

/** Flattener patrols. Patrol speed is half of `speed` (FLATTENER.patrolSpeedFactor). */
export const SKYRAIL_FLATTENERS = {
  /** Rail Flattener: slow, so a runner who keeps moving never meets it. */
  railSpeed: 260,
  railAggro: 220,
  /** Rooftop Flatteners on the flattened antenna farm and turbine plaza. */
  roofSpeed: 300,
  roofAggro: 260,
  /** Vent Flattener: faster than run speed (250), slower than a hop chain. It is the vents' bhop gate. */
  ventsSpeed: 320,
  ventsAggro: 280,
} as const;

/** Seconds each walkthrough leg may take before it fails. */
export const SKYRAIL_LEG_SECONDS = {
  mainRun: 90,
  short: 20,
  route: 45,
  delivery: 60,
  sprint: 30,
} as const;

/** Seconds to stand still for dialogue in the walkthrough. */
export const SKYRAIL_TALK_SECONDS = 2;

/** Geometry constants shared by the builders. */
export const SKYRAIL_GEOMETRY = {
  /** Buildings run down to this street height. Nothing collides below the roofs except walls. */
  streetY: 0,
  /** Below this the player respawns. Lower than every walkable roof. */
  killPlaneY: 200,
  /** Thickness of ramp-free slabs such as the rail deck and catwalks. */
  slab: 32,
  /** Spline points sit this far above the floor. */
  footLift: 8,
} as const;
