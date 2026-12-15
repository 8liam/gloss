import type { Vec3Tuple } from '../../lib/contracts';
import { joinPieces } from './the-cloud.builders';
import { TC_HALL, TC_LAYOUT } from './the-cloud.config';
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

/** Lobby bhop run-up, then three surf drops joined by two bridges and the rack aisle. */
const gauntlet: LinePiece = {
  points: [
    LOBBY_POINT, // 0
    [4300, 904, 0], // 1 lobby edge
    [4500, 836, 0], // 2 onto surf 1 (faces -Z)
    [5300, 596, 0], // 3 off surf 1
    [5700, 392, 0], // 4 glass bridge 1
    [6700, 392, 0], // 5 bridge 1 edge
    [6900, 324, 0], // 6 onto surf 2 (faces +Z)
    [7700, 84, 0], // 7 off surf 2
    [8100, -120, 0], // 8 rack aisle
    [9100, -120, 0], // 9 aisle edge
    [9300, -188, 0], // 10 onto surf 3 (faces -Z)
    [10100, -428, 0], // 11 off surf 3
    [10500, -632, 0], // 12 glass bridge 3
    GAUNTLET_FINISH, // 13 finish gate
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
