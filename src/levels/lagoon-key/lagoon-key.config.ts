/**
 * Lagoon Key tuning. Pars come from the story data (DESIGN.md "Level
 * contracts"); the fast-line par is this area's own. Distances in Source
 * units, times in seconds.
 */
export const LAGOON_PARS = {
  /** Intended speed line, hut to lighthouse door. Not a story par. */
  fastLine: 45,
  /** `main-first-sync`, dock to lighthouse. */
  firstOrb: 60,
  /** `lk-orb-ferry`, north pier to lighthouse. */
  ferryNorth: 40,
  /** `lk-orb-ferry`, south pier to lighthouse. */
  ferrySouth: 45,
  /** `lk-trial-dune-loop` quest par. Dash's ghost is tighter. */
  duneLoop: 38,
} as const;

/** Flatteners on the far beach. Slower than run speed (250), so moving always escapes. */
export const LAGOON_FLATTENER = {
  speed: 200,
  aggroRadius: 320,
  /** Patrol height above the sand. */
  hoverY: 48,
} as const;

/** Shared heights. The hub sits on one sand slab at y 0. */
export const LAGOON_HEIGHTS = {
  sand: 0,
  slabBottom: -64,
  boardwalk: 8,
  /** Driftwood log tops: 32u over the boardwalk, above the 18u step, below the 56u jump. Teaches the jump. */
  log: 40,
  /** Kite triggers start here: above a standing hull on a crest (48 + 72), so only a hop reaches them. */
  kiteFloor: 130,
  /** Vent ledges: above the 56u jump, below the 74u crouch-jump. */
  ventLedge: 64,
  ventRoof: 176,
  ventTop: 224,
  ridge: 512,
  turbineDeck: 1152,
  lighthouseTop: 1024,
  killPlane: -1024,
  /** Sea surface (visual) and the top of the respawn volume just under it. */
  sea: -24,
  seaTrigger: -40,
} as const;

/** Dune crests: gentle standable sides, a flat top (a sharp apex wedges the hull), base buried in the slab. */
export const LAGOON_DUNE = { height: 48, slopeDeg: 12, topHalf: 48, bury: 16 } as const;

/** Ladder strips: thin and flush with the wall, running past the top floor so the climb ends over the edge. */
export const LAGOON_LADDER = { depth: 4, overrun: 16, halfWidth: 32 } as const;

/** Gloss-field grid cells per side. The hub is glossy and never flattens. */
export const LAGOON_GLOSS_RESOLUTION = 128;

/** Walkthrough leg time limits. */
export const LAGOON_LEG_SECONDS = {
  short: 20,
  medium: 40,
  long: 60,
} as const;

/** Walkthrough test tolerances. */
export const LAGOON_WALKTHROUGH_TEST = {
  /** A leg is done inside this XZ distance of its last point. */
  endRadius: 64,
  /** ...and this vertical distance. */
  endHeight: 128,
  /** ...after this share of the spline's length. */
  endProgress: 0.9,
  /** An NPC interact counts inside this XZ distance of the NPC. */
  talkRadius: 128,
} as const;
