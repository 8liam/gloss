/**
 * Media District tuning. Heights and pars are in Source units and seconds.
 * Raw brush coordinates live in the geometry modules; the numbers that set
 * how the district plays live here.
 */

/** Floor tops of the three street levels. */
export const MD_LEVELS = {
  /** Upper deck: arrival plaza, Broadcast Avenue, the headline ring, Tank Street, the uplink roof. */
  deck: 0,
  /** The Low Feed: the sunken, flattest plaza east of the Signal Gorge. */
  feed: -512,
  /** Captain's island at the bottom of the sinkhole. */
  island: -1280,
  /** The drain beside the island, the one-way way out. */
  drain: -1536,
} as const;

/** Slab thickness under every walkable floor. */
export const MD_SLAB = 32;

/** Player respawns below this. */
export const MD_KILL_PLANE_Y = -2048;

/** Route pars (seconds). Contract pars (the delivery) come from story data and must match it. */
export const MD_PARS = {
  /** Intended speedrun line, spawn to uplink. Measured about 20 s by the autopilot. */
  fastLine: 24,
  /** Dash's headline loop. Measured about 12 s by the autopilot. */
  headlineLoop: 14,
  /** `md-breaking-news`, fixed by the quest. */
  breakingNews: 40,
} as const;

/** Flattener tuning per role. Hunt speed sits under the line speed of its section, so only a stopped player gets caught. */
export const MD_FLATTENERS = {
  /** Low Feed sweepers: slower than a run. */
  feed: { speed: 220, aggroRadius: 320 },
  /** Overhead avenue drones: they watch, they rarely reach. */
  avenue: { speed: 200, aggroRadius: 256 },
  /** Small-space guards (island, newsroom roof, uplink roof). */
  guard: { speed: 180, aggroRadius: 256 },
  /** Catwalk chaser: faster than a walk (130), slower than a run (250), so only a committed run reaches the slideshow. */
  catwalk: { speed: 190, aggroRadius: 256 },
} as const;

/** Hover height of a Flattener above the floor it patrols. */
export const MD_FLATTENER_HOVER = 48;

/** Gloss field grid resolution (cells per side). */
export const MD_GLOSS_RESOLUTION = 256;

/** Radii of entity spheres. */
export const MD_RADII = {
  checkpoint: 128,
  orb: 96,
  sound: 768,
} as const;

/** Walkthrough leg time limits (seconds): generous, the test reports the real times. */
export const MD_LEG_SECONDS = {
  short: 20,
  medium: 40,
  long: 60,
} as const;

/** Seconds the walkthrough stands still after talking to someone. */
export const MD_TALK_WAIT = 2;

/** Seconds a walkthrough leg stands still after landing, to shed hop speed before a drop. */
export const MD_SETTLE_WAIT = 1;
