/**
 * Aquarium Plaza tuning. Distances in Source units, speeds in u/s, times in
 * seconds. Raw coordinates live in the level data; numbers that tune the
 * play (pars, slopes, Flatteners, leg budgets) live here.
 */

/** Geometry constants shared by the builders. */
export const AP_BUILD = {
  rampThickness: 32,
  /** Extra slope length so the two faces of a V-trough overlap below the crease. */
  troughOverlap: 48,
  wallThickness: 32,
  tankFrame: 16,
  ladderDepth: 4,
  ladderHalfWidth: 32,
  /** Ladder volumes run this far above the top floor. */
  ladderOvershoot: 16,
  /** Walkable wedges are this deep, so the slab fills the space under the slope down to the floor and nothing can get under it. */
  wedgeThickness: 400,
} as const;

/** Surf angles, degrees from horizontal. The brief asks for 50 to 65. */
export const AP_SURF = {
  /** The first slide, a V-trough that cannot be failed. */
  trough: 55,
  /** The chained shark-pool ramps and the tank ring. */
  chain: 60,
  /** Skill-gate slides (clownfish tank, shark-tank roof). */
  gate: 58,
} as const;

/** Route pars. Quest pars come from story data; the rest are set here. */
export const AP_PARS = {
  /** About 1.2x the autopilot's clean run (25.9 s). */
  fastLine: 31,
  /** Quest par from DESIGN.md (`ap-kiosk-refill`, 50 s). */
  kioskRefill: 50,
  /** Level-set par for the tank ring, about 1.3x a clean lap (14.6 s); Dash's ghost is the real target. */
  tankRing: 19,
  /** Skill-gate time trials: about 1.3x a clean run, so only the named skill finishes them under par. */
  clownfishGate: 11,
  weatherGate: 13,
  bubbleGate: 9,
  tetraGate: 3,
} as const;

/** Flatteners: just under run speed. Keep moving and they never close; stop and they do. */
export const AP_FLATTENERS = {
  speed: 240,
  aggroRadius: 300,
  /** Hover height above the floor, units. */
  hover: 40,
} as const;

/** Gloss field. */
export const AP_GLOSS = {
  resolution: 128,
} as const;

/** Kill plane: well under the shark pool floor. */
export const AP_KILL_PLANE_Y = -1024;

/** Walkthrough leg budgets (seconds the autopilot may take). */
export const AP_LEG_SECONDS = {
  short: 20,
  medium: 40,
  long: 75,
  /** Standing time for a dialogue or a cutscene. */
  talk: 2,
  /** Standing time to shed speed before a gate that starts from rest. */
  settle: 1,
} as const;
