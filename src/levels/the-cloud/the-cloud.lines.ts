import type { Vec3Tuple } from '../../lib/contracts';
import { joinPieces, rampLanding } from './the-cloud.builders';
import { TC_GAUNTLET, TC_HALL, TC_LAYOUT } from './the-cloud.config';
import type { LinePiece } from './the-cloud.types';

/**
 * Every designed line through the Cloud, as pieces. Routes and walkthrough
 * legs are joined from the same pieces, so their hints can never drift apart.
 * Points sit at foot height plus 8. The run goes +X.
 */

/** Spawn on the cloud shelf. Jump is released: the climb wants run speed. */
export const SPAWN_POINT: Vec3Tuple = [-200, 8, 0];
/** Top of the server-rack ladder, on the lobby deck: where the gauntlet proper begins. */
export const LOBBY_POINT: Vec3Tuple = [2500, TC_LAYOUT.lobbyY + 8, 0];
/** Packet stream start gate, on the lobby's south side. */
export const PACKETS_START: Vec3Tuple = [3900, TC_LAYOUT.lobbyY + 8, TC_LAYOUT.packetLaneZ];
/** Gauntlet finish gate, at the end of the last glass bridge. */
const HALL_Y = TC_HALL.floorY + 8;
export const GAUNTLET_FINISH: Vec3Tuple = [TC_HALL.x0 - 100, HALL_Y, 0];
/** Where the packet-stream side trip ends: back on the spawn, where the climb leg starts. */
export const SHELF_RETURN: Vec3Tuple = SPAWN_POINT;
/** Where the walk stops in front of the council. */
export const COUNCIL_POINT: Vec3Tuple = [TC_HALL.x0 + 500, HALL_Y, 0];

/** Shelf run-up: release jump at once and settle to run speed. */
const shelf: LinePiece = {
  points: [SPAWN_POINT],
  hints: [{ at: 0, action: 'release-jump' }],
};

/** Two 64u cloud puffs (crouch-jumps), then the 768u rack ladder to the lobby. */
const climb: LinePiece = {
  points: [
    [1300, 8, 0], // 0 crouch-jump, 100u before the first puff face
    [1550, 72, 0], // 1 on puff 1
    [1800, 72, 0], // 2 crouch-jump, 100u before the second puff face
    [2050, 136, 0], // 3 on puff 2
    [2280, 136, 0], // 4 ladder base
    [2280, 904, 0], // 5 ladder top
    LOBBY_POINT, // 6 lobby deck: hop again
  ],
  hints: [
    { at: 0, action: 'crouch-jump' },
    { at: 2, action: 'crouch-jump' },
    { at: 6, action: 'hold-jump' },
  ],
};

/**
 * The four points that ride one surf ramp, from its deck edge: the last hop
 * on the deck, onto the ramp, off its foot, and down onto the floor below.
 */
function surf({ deckEdgeX, deckY }: { readonly deckEdgeX: number; readonly deckY: number }): Vec3Tuple[] {
  return [
    [deckEdgeX - 100, deckY + 8, 0],
    [deckEdgeX + 100, deckY - 60, 0],
    [deckEdgeX + 900, deckY - 300, 0],
    [deckEdgeX + 1300, deckY - 504, 0],
  ];
}

/**
 * Lobby bhop run-up, then three surf drops. Bridge 1 steps down 96u into a
 * weave of server towers, the rack aisle threads the giant tower's doorway
 * and steps down 128u, and bridge 3 runs under the cloud arch to the hall.
 */
const [SURF_1, SURF_2, SURF_3] = TC_GAUNTLET.ramps;
const [TOWER_A_X, TOWER_B_X] = TC_GAUNTLET.weaveTowerX;
const WEAVE_Z = TC_GAUNTLET.weaveLineZ;
const BRIDGE_1_LOW_Y = SURF_2.deckY + 8;
const AISLE_Y = rampLanding(SURF_2).y + 8;
const gauntlet: LinePiece = {
  points: [
    LOBBY_POINT, // 0
    ...surf(SURF_1), // 1-4 surf 1 (faces -Z) onto bridge 1
    [TOWER_A_X, BRIDGE_1_LOW_Y, WEAVE_Z], // 5 past the step, north of server tower A
    [TOWER_B_X, BRIDGE_1_LOW_Y, -WEAVE_Z], // 6 south of server tower B
    ...surf(SURF_2), // 7-10 surf 2 (faces +Z) into the rack aisle
    [TC_GAUNTLET.stepX[1] - 50, AISLE_Y, 0], // 11 through the giant tower's doorway, then the step down
    ...surf(SURF_3), // 12-15 surf 3 (faces -Z) onto bridge 3, under the cloud arch
    GAUNTLET_FINISH, // 16 finish gate
  ],
  hints: [],
};

/** Past the finish: stop hopping and run into the original servers. */
const toCouncil: LinePiece = {
  points: [GAUNTLET_FINISH, COUNCIL_POINT],
  hints: [{ at: 0, action: 'release-jump' }],
};

/**
 * After the choice: from beside Ada (where the interact step leaves you) to
 * the glass lift on the north wall. This is `exit-lagoon-key`, the path the
 * playthrough driver walks to leave the area.
 */
const toExit: LinePiece = {
  points: [
    [TC_HALL.x0 + 610, HALL_Y, -100],
    [TC_HALL.x0 + 500, HALL_Y, 400],
    [TC_HALL.x0 + 500, HALL_Y, 690],
  ],
  hints: [],
};

/** The packet-stream gate route: lobby run-up, eight stepping packets, the gate gap, the island. */
const packets: LinePiece = {
  points: [
    PACKETS_START, // 0
    [2400, 904, -1100], // 1 lobby edge
    [252, 648, -1100], // 2 last packet
    [-1500, 136, -1100], // 3 island finish
  ],
  hints: [],
};

/**
 * From the lobby to the packet gate, and from the island back down to the
 * shelf. The side trip runs before the main climb, from the spawn and back to
 * it, so its return never passes the start of another leg.
 */
const toPackets: LinePiece = {
  points: [LOBBY_POINT, [4300, 904, -500], [4300, 904, -1100], PACKETS_START],
  hints: [],
};
const islandToShelf: LinePiece = {
  points: [
    [-1500, 136, -1100],
    [-1900, 136, -1100], // across the wallpaper
    [-1700, 8, -600], // drop onto the shelf
    [-900, 8, -120],
    SHELF_RETURN, // back on the spawn, ready for the climb
  ],
  hints: [],
};

export const LINES = {
  /** tc-gauntlet: the whole main run, spawn to the finish gate. */
  gauntletRoute: joinPieces(shelf, climb, gauntlet),
  packetsRoute: packets,
  wtAscent: joinPieces(shelf, climb),
  wtPackets: joinPieces(shelf, climb, toPackets, packets, islandToShelf),
  wtGauntlet: joinPieces(gauntlet, toCouncil),
  exitLagoonKey: toExit,
} as const;
