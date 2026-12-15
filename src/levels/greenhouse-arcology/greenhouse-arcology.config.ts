/**
 * Greenhouse Arcology tuning. Pars in seconds, distances in Source units.
 * Raw coordinates live in the geometry modules; numbers someone would tune live here.
 */
export const GA_PARS = {
  /** Intended speedrun line: atrium bhop, crouch-jump terraces, two trellis ladders, roof surf. */
  fastLine: 52,
  /** Dash's vine climb (time-trial, ghost). Level-set par. */
  vineClimb: 36,
  /** Story contract par (ga-gadget-sticky-note). */
  stickyNoteLine: 40,
  /** Story contract par (ga-seed-vault). */
  seedVault: 65,
} as const;

/** Terrace geometry: every planter step is a crouch-jump (standing jump tops out at 56.8u, crouch-jump at 74.8u). */
export const GA_TERRACE = {
  stepRise: 64,
  stepDepth: 384,
  /** Crouch-jump takeoff this far before a step face, so the jump apex meets the lip at run speed. */
  takeoffLead: 100,
} as const;

/** Solar-glass roof pitch, degrees from horizontal. Inside the 50-70 comfortable surf band. */
export const GA_ROOF_PITCH = 60;

/** Flattener patrols. Hunting speed in u/s, aggro radius in units. */
export const GA_FLATTENER = {
  terrace: { speed: 220, aggroRadius: 240 },
  tier1: { speed: 220, aggroRadius: 200 },
  canopy: { speed: 240, aggroRadius: 220 },
} as const;

/** Walkthrough stand-still times, seconds: an NPC chat, and Ada's radio call on the canopy. */
export const GA_WALKTHROUGH_WAIT = {
  talk: 2,
  radio: 6,
} as const;
