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

/** The original servers' hall: where it starts along the run, and its floor. */
export const TC_HALL = {
  x0: 14400,
  floorY: -864,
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
   * packet. The fall takes about 1.57 s, so a 400 u/s hop from the very edge
   * lands about 630u out (short), and a 700 u/s bhop clears it from anywhere
   * on the last packet (about 1100u).
   */
  gateGap: 720,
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
   * Crossers sweep across each landing floor just where a half-speed surf
   * exit comes down (about 400 u/s lands this far past the floor's start).
   * A full-speed exit is still well above them there and lands past their
   * reach, so only a slow or bad landing gets hunted. Aggro stays under the
   * full-speed flight height over them; hunt speed sits between a half-speed
   * run and a full-speed one.
   */
  crosser: { speed: 360, aggroRadius: 200, sweepHalfWidth: 160, height: 40, landingInset: [650, 650, 650] },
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
 * The giant server tower astride the rack aisle. Its doorway is the shortcut:
 * dead straight but only this wide and tall, so a drifting line scrapes the
 * jambs and bleeds speed. The open lane round its south side is safe but
 * makes you jog. Its top is the tallest thing in the Cloud.
 */
export const TC_GIANT_TOWER = { doorHalfWidth: 32, doorHeight: 160, laneEdgeZ: -96, topY: 2400 } as const;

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
