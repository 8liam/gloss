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

/**
 * Flattener hunters, in u/s and units. Each one patrols beside the line, not on it, so it can only
 * acquire a runner from the side or behind, and each hunts slower than the line moves past it:
 * run speed between planter faces is 250 and a ladder climbs at 200. A player who stops inside the
 * aggro radius is caught; one who keeps moving is not.
 */
export const GA_FLATTENER = {
  terraceWest: { id: 'flattener-terraces-west', speed: 160, aggroRadius: 450 },
  terraceEast: { id: 'flattener-terraces-east', speed: 160, aggroRadius: 450 },
  tier1: { id: 'flattener-tier-1', speed: 100, aggroRadius: 480 },
  canopy: { id: 'flattener-canopy', speed: 150, aggroRadius: 470 },
} as const;

/** A player who stands still at a stall site (an A takeoff, the trellis-1 foot, the canopy landing) is touched within this many seconds, whatever phase the patrols are in. */
export const GA_STALL_SECONDS = 10;

/** Walkthrough stand-still times, seconds: an NPC chat, Ada's radio call on the canopy, and landing after the vault drop. */
export const GA_WALKTHROUGH_WAIT = {
  talk: 2,
  radio: 6,
  land: 1,
} as const;
