import type { LevelInput, Vec3Tuple } from '../../lib/contracts';
import { foot } from './skyrail-heights.builders';
import { FINISH_X, ROOF as R, SPAN as S } from './skyrail-heights.layout';

type SplineInput = NonNullable<LevelInput['splines']>[number];
export type RouteHintInput = NonNullable<NonNullable<LevelInput['routes']>[number]['hints']>[number];

const P = R.turbinePlaza;
const F = R.antennaFarm;

/** The bubble trail (fast line). Indices are referenced by FAST_LINE_HINTS. */
export const FAST_LINE_POINTS: readonly Vec3Tuple[] = [
  foot(0, R.station, 0), // 0 spawn, start gate
  foot(700, R.station, 0), // 1 station edge
  foot(1500, R.glassOffice1, 0), // 2 glass office 1
  foot(2700, R.glassOffice2, 0), // 3 glass office 2
  foot(4100, R.garden, 0), // 4 rooftop garden
  foot(5150, R.tank1, 0), // 5 tank 1
  foot(5700, R.tank2, 0), // 6 tank 2: stop hopping for the ladder
  foot(S.westTower[0] - 24, R.tank2, 0), // 7 ladder base
  foot(S.westTower[0] - 24, R.rail, 0), // 8 ladder top
  foot(6600, R.rail, 0), // 9 maglev deck: hop again
  foot(9500, R.rail, 0), // 10 deck end
  foot(10400, F, 0), // 11 antenna farm
  foot(FINISH_X, P, 0), // 12 finish, turbine plaza
];

export const FAST_LINE_HINTS: readonly RouteHintInput[] = [
  { at: 6, action: 'release-jump' },
  { at: 9, action: 'hold-jump' },
];

/** Turbine sunset gate route: plaza -> ramp -> landing -> ramp -> hub. */
export const TURBINE_LINE_POINTS: readonly Vec3Tuple[] = [
  foot(11800, P, 700),
  foot(11800, P, 900),
  foot(11800, R.turbineLanding, 1500),
  foot(11800, R.turbineLanding, 1900),
  foot(11800, R.turbineHub, 2300),
  foot(11800, R.turbineHub, 2520),
];

/** Mood-meter vents gate route: farm north pad -> four vent caps stepping down -> plaza. */
export const VENTS_POINTS: readonly Vec3Tuple[] = [foot(9900, F, 768), foot(10200, 1128, 768), foot(10968, 1056, 768), foot(11300, P, 768)];

/** Maglev sprint: sprint platform -> along the deck beside the stalled train -> west tower top. */
export const SPRINT_POINTS: readonly Vec3Tuple[] = [
  foot(9520, R.rail, -480),
  foot(9440, R.rail, -160),
  foot(9200, R.rail, 0),
  foot(6600, R.rail, 0),
  foot(6320, R.rail, 0),
];

/** Rooftop relay delivery line: commuter -> orb -> plaza edge -> relay roof 2 -> relay roof 3 dropoff. */
export const RELAY_POINTS: readonly Vec3Tuple[] = [
  foot(11440, P, -130),
  foot(11500, P, -320),
  foot(11600, P, -1000),
  foot(11600, R.relay2, -1450),
  foot(11600, R.relay3, -2150),
  foot(11600, R.relay3, -2300),
];

/** Antenna boost delivery line: Ada -> orb -> ladder -> mast top dropoff. */
export const ANTENNA_POINTS: readonly Vec3Tuple[] = [
  foot(10010, F, -300),
  foot(10080, F, -304),
  foot(10172, F, -304),
  foot(10172, R.antennaTop, -304),
  foot(10296, R.antennaTop, -304),
];

/** Collectible spots: at the end of their walkthrough legs, 40u above the floor. */
export const ITEM_SPOTS = {
  wallpaper: [11800, R.turbineHub + 40, 2620],
  gadget: [11420, P + 40, 768],
  fish: [10640, R.koiDeck + 40, -1520],
} as const satisfies Record<string, Vec3Tuple>;

const itemFoot = (spot: Vec3Tuple): Vec3Tuple => [spot[0], spot[1] - 32, spot[2]];

/** Walkthrough connector splines, in story order. */
export const WALKTHROUGH_SPLINES = {
  toPlain: [foot(FINISH_X, P, 0), foot(11960, P, -380)],
  toGrower: [foot(11960, P, -380), foot(12080, P, -100), foot(12080, P, 500), foot(11800, P, 700)],
  turbine: [...TURBINE_LINE_POINTS, itemFoot(ITEM_SPOTS.wallpaper)],
  turbineReturn: [
    itemFoot(ITEM_SPOTS.wallpaper),
    foot(11800, R.turbineHub, 2300),
    foot(11800, R.turbineLanding, 1900),
    foot(11800, R.turbineLanding, 1500),
    foot(11800, P, 880),
    foot(12050, P, 500),
    foot(12050, P, -100),
    foot(11440, P, -130),
  ],
  relayReturn: [
    foot(11600, R.relay3, -2300),
    foot(12050, R.relay3, -2200),
    foot(12050, R.relay3, -2072),
    foot(12050, R.relay2, -1712),
    foot(12050, R.relay2, -1384),
    foot(12050, P, -1024),
    foot(12050, P, -900),
    foot(11500, P, -420),
    foot(11300, P, -420),
    foot(S.antennaFarm[1], F, -420),
    foot(10500, F, -460),
    foot(10100, F, -460),
    foot(10010, F, -300),
  ],
  toVents: [
    foot(10296, R.antennaTop, -304),
    foot(10296, R.antennaTop, -150),
    foot(10200, F, -60),
    foot(9950, F, 250),
    foot(9900, F, 768),
  ],
  vents: [...VENTS_POINTS, itemFoot(ITEM_SPOTS.gadget)],
  toMika: [itemFoot(ITEM_SPOTS.gadget), foot(12080, P, 560), foot(12080, P, -300), foot(11480, P, -700)],
  koi: [
    foot(11480, P, -700),
    foot(11330, P, -1000),
    foot(11160, P, -1120),
    foot(11070, R.turbinePlaza - 160, -1330),
    foot(11000, R.turbinePlaza - 260, -1380),
    foot(10860, R.koiDeck + 160, -1390),
    foot(10700, R.koiDeck, -1450),
    itemFoot(ITEM_SPOTS.fish),
  ],
  koiReturn: [
    itemFoot(ITEM_SPOTS.fish),
    foot(10460, R.koiDeck, -1560),
    foot(10300, R.koiReturn, -1560),
    foot(9720, R.koiReturn, -1560),
    foot(9696, R.koiReturn, -1324),
    foot(9696, R.rail, -1324),
    foot(9696, R.rail, -1100),
    foot(9520, R.rail, -480),
  ],
} as const satisfies Record<string, readonly Vec3Tuple[]>;

export type WalkthroughSplineKey = keyof typeof WALKTHROUGH_SPLINES;

const wtId = (key: string): string => `wt-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** Spline id of a walkthrough connector. */
export function walkthroughSplineId(key: WalkthroughSplineKey): string {
  return wtId(key);
}

export function levelSplines(patrols: readonly SplineInput[]): SplineInput[] {
  return [
    { id: 'fast-line', points: [...FAST_LINE_POINTS] },
    { id: 'wt-main-run', points: [...FAST_LINE_POINTS] },
    { id: 'turbine-sunset-line', points: [...TURBINE_LINE_POINTS] },
    { id: 'mood-meter-vents', points: [...VENTS_POINTS] },
    { id: 'maglev-sprint', points: [...SPRINT_POINTS] },
    { id: 'rooftop-relay', points: [...RELAY_POINTS] },
    { id: 'antenna-orb', points: [...ANTENNA_POINTS] },
    ...Object.entries(WALKTHROUGH_SPLINES).map(([key, points]) => ({ id: wtId(key), points: [...points] })),
    ...patrols,
  ];
}
