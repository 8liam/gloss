/**
 * The Cloud tuning. Pars, speeds and builder dimensions live here; raw
 * coordinates stay in the section modules. Units are Source units, seconds.
 */

/** Route pars. The contract fixes both (DESIGN.md "Level contracts" -> the-cloud). */
export const TC_PARS = {
  /** Main run, spawn to the original servers (`main-the-cloud`). */
  gauntlet: 150,
  /** Packet stream bhop gate (`tc-wallpaper-cloud-interior`). */
  packets: 25,
} as const;

/** Route ids. */
export const TC_ROUTES = {
  gauntlet: 'tc-gauntlet',
  packets: 'tc-cloud-interior-packets',
} as const;

/** Surf ramp builder. Same proportions as the fixture course ramp, which the autopilot is proven on. */
export const TC_SURF = {
  angle: 60,
  /** Ramp slab half extents: half length along the run, thickness, half depth down the slope. */
  halfExtents: [500, 16, 360],
  /** Ramp centre relative to the deck edge it hangs off: along the run, below the deck, sideways. */
  centreOffset: [500, -280, 108.5],
  /** The landing floor after a ramp starts this far past the deck edge, this far below the deck. */
  landingOffset: [900, -512],
} as const;

/** Fixed heights and edges the section modules share. Source units. */
export const TC_LAYOUT = {
  /** Top of the lobby deck, where the climb ends and the gauntlet and packet stream start. */
  lobbyY: 896,
  /** West edge of the lobby deck: the rack tower's east face, and where the packet stream hangs off. */
  lobbyEdgeX: 2364,
  /** Z of the packet stream's centre line, south of the lobby. */
  packetLaneZ: -1100,
} as const;

/**
 * The gauntlet's layout. Each surf ramp hangs off a deck edge and lands on a
 * floor TC_SURF.landingOffset past and below it. Bridge 1 and the rack aisle
 * each step down once, onto the deck the next ramp hangs off.
 */
export const TC_GAUNTLET = {
  ramps: [
    { id: 'surf-1', deckEdgeX: 4400, deckY: TC_LAYOUT.lobbyY, side: 1 },
    { id: 'surf-2', deckEdgeX: 8600, deckY: 288, side: -1 },
    { id: 'surf-3', deckEdgeX: 12200, deckY: -352, side: 1 },
  ],
  /** X of the step down on bridge 1 and in the rack aisle. Each lower part is the next ramp's deck. */
  stepX: [7200, 11400],
  /** Weave towers on bridge 1's lower part, and how far either side of them the fast line passes. */
  weaveTowerX: [7500, 8100],
  weaveLineZ: 150,
} as const;

const LAST_RAMP = TC_GAUNTLET.ramps[2];

/** The original servers' hall: it starts where bridge 3 ends, on bridge 3's level. */
export const TC_HALL = {
  x0: 14400,
  floorY: LAST_RAMP.deckY + TC_SURF.landingOffset[1],
} as const;

/** Server rack bodies in a rack row: length along the row, and the gap between racks. */
export const TC_RACK = { length: 160, gap: 16 } as const;

/** Floor slab thickness for decks, bridges and packets. */
export const TC_SLAB = 32;

/**
 * Bridges and the rack aisle are this wide (z half-width). The flattened strip
 * down their middle is narrower, so one fast pass repaints all of it: the
 * area can reach 100% restored, which the Fork ending needs.
 */
export const TC_BRIDGE_HALF_WIDTH = 256;
export const TC_FLAT_STRIP_HALF_WIDTH = 120;
/** The flattened strip is cut into pieces this long, each centred on the fast line where it weaves. */
export const TC_FLAT_STRIP_PIECE = 200;
/** The strip on the last bridge stops this far short of the hall, at the finish gate. */
export const TC_FLAT_STRIP_END_INSET = 200;

/** Packet stream: packet length along the stream, seam between packets, drop per packet, half width. */
export const TC_PACKETS = {
  length: 256,
  seam: 24,
  drop: 32,
  count: 8,
  halfWidth: 192,
  /**
   * The gate gap to the island, and how far the island sits below the last
   * packet. The fall takes about 1.57 s. A 400 u/s hop from the lip,
   * air-strafing all the way down, reaches about 690u before it drops below
   * the island top (short); a bhop leaving near 770 u/s jumps about 1130u,
   * enough to clear from anywhere on the last packet.
   */
  gateGap: 800,
  gateDrop: 512,
} as const;

/** Flatteners. Hunt speeds stay below the player's speed on each section, so only a stop gets caught. */
export const TC_FLATTENERS = {
  /** Flankers beside each bridge: they hunt whoever slows down after a surf. */
  flank: { speed: 380, aggroRadius: 600, sideOffset: 520, height: 56, startInset: 200, endInset: 400 },
  /** Lobby sentry: punishes standing about at the top of the climb. */
  lobby: { speed: 260, aggroRadius: 300 },
  /** Chasers trailing up a side lane of each floor from behind the ramp: the stand-in for a moving flatten front. */
  front: { speed: 560, aggroRadius: 460, sideOffset: 400, height: 56, behind: 300, endInset: 400 },
  /**
   * Crossers sweep across each landing floor just ahead of where a
   * half-speed surf exit comes down (about 400 u/s lands 550u past the
   * floor's start). A full-speed exit is still in the air over them and
   * lands past them, so only a slow or bad landing runs into one. They hunt
   * slower than 400 u/s, so a run that keeps moving shakes one off after a
   * single strike.
   */
  crosser: { speed: 360, aggroRadius: 200, sweepHalfWidth: 160, height: 40, landingInset: 650 },
  /**
   * The last bridge leads into the council room, where you stand still on
   * purpose. Its flankers patrol only the bridge's first stretch with a short
   * aggro, so a chase is lost (1.5x aggro) long before the hall, and it has no
   * front chaser.
   */
  finalBridge: { aggroRadius: 400, patrolLength: 400 },
} as const;

/** Weave towers on bridge 1: half size along the run and across it, and height above the floor. */
export const TC_WEAVE_TOWER = { halfX: 60, halfZ: 48, height: 700 } as const;

/**
 * The giant server tower across the rack aisle, the tallest thing in the
 * Cloud. Its doorway is the shortcut: dead straight on the line, but only
 * this wide and tall, so an entry off the line slams into the tower's face.
 * The side bay round its south side, a glass balcony outside the racks, is
 * the safe way, but it doglegs out and back.
 */
export const TC_GIANT_TOWER = {
  x: [10800, 11200],
  doorHalfWidth: 32,
  doorHeight: 160,
  topY: 2400,
  /** Side bay: where it opens off the aisle and rejoins it, and its outer edge. */
  bay: { x: [10600, 11400], outerZ: -440 },
} as const;

/** Wayfinding bubbles float this far above the line. */
export const TC_BUBBLE_HEIGHT = 96;

/** Sound and interaction radii. */
export const TC_SOUND_RADIUS = { machine: 900, ambience: 1600 } as const;

/** Checkpoint radii. */
export const TC_CHECKPOINT_RADIUS = { small: 96, line: 200, hall: 220 } as const;

/** Gloss field grid. */
export const TC_GLOSS_RESOLUTION = 256;

/** Kill plane, well under the lowest floor (the original servers at y -864). */
export const TC_KILL_PLANE_Y = -1400;

/** Walkthrough leg time limits. */
export const TC_LEG_SECONDS = {
  ascent: 40,
  packets: 90,
  gauntlet: 60,
  exit: 20,
} as const;
