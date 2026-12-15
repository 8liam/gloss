/**
 * Shared coordinates for Skyrail Heights. The main line runs west to east
 * along +X at z = 0, stepping down roof by roof, climbs the west service
 * tower onto the maglev deck, and drops onto the flattened east roofs.
 * Side content hangs off the two east roofs (the antenna farm and the
 * turbine plaza). Roof tops (Y) are listed here; spans live with the brushes.
 */
export const ROOF = {
  station: 1536,
  glassOffice1: 1376,
  glassOffice2: 1216,
  garden: 1056,
  tank1: 928,
  tank2: 832,
  rail: 1344,
  antennaFarm: 1152,
  turbinePlaza: 1024,
  // Side content.
  turbineLanding: 1280,
  turbineHub: 1472,
  relay2: 864,
  relay3: 704,
  koiDeck: 384,
  koiReturn: 256,
  antennaTop: 1920,
  koiTowers: 2048,
} as const;

/** X spans of the main-line roofs. */
export const SPAN = {
  station: [-640, 768],
  glassOffice1: [928, 2016],
  glassOffice2: [2192, 3280],
  garden: [3472, 4688],
  tank1: [4848, 5296],
  tank2: [5424, 6176],
  westTower: [6176, 6432],
  rail: [6432, 9600],
  antennaFarm: [9792, 11008],
  turbinePlaza: [11136, 12288],
} as const;

/** The main line's finish, in front of Plain's broadcast screen. */
export const FINISH_X = 11904;

/**
 * The plaza fountain stands on the old z = 0 line just before the finish, so
 * the fast line weaves round its south side. Kept north of z = -40 so the
 * side legs that cross the plaza at z = -100 pass it.
 */
export const PLAZA_FOUNTAIN = { x: [11620, 11740], z: [-40, 200], height: 160 } as const;

/** Where the fast line rounds the fountain (south side), and where it joins the plaza. */
export const PLAZA_WEAVE = { entry: [11480, 0], apex: [11680, -200] } as const;

/** Where the player ends up after Plain's broadcast: the start of the exit to the hub. */
export const PLAIN_SPOT = [11960, -380] as const;

/**
 * Z span of the east exit trigger: the north end of the plaza's east edge.
 * The finish runout and the turn to Plain sweep the edge south of z = 0.
 */
export const EXIT_EAST_Z = [640, 960] as const;
