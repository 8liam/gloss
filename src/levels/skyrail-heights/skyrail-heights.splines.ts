import { HUB_AREA_ID, type LevelInput, type Vec3Tuple } from '../../lib/contracts';
import { foot } from './skyrail-heights.builders';
import { EXIT_EAST_Z, FINISH_X, PLAIN_SPOT, PLAZA_WEAVE as WEAVE, ROOF as R, SPAN as S } from './skyrail-heights.layout';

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
  foot(WEAVE.entry[0], P, WEAVE.entry[1]), // 12 turbine plaza
  foot(WEAVE.apex[0], P, WEAVE.apex[1]), // 13 round the plaza fountain, south side
  foot(FINISH_X, P, 0), // 14 finish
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

/**
 * Collectible spots: at the end of their walkthrough legs, 40u above the floor.
 * The gadget sits at 64u, mid-hop height, because the vents' hop chain runs
 * through it: a hop's apex passes over a 40u item.
 */
export const ITEM_SPOTS = {
  wallpaper: [11800, R.turbineHub + 40, 2620],
  gadget: [11420, P + 64, 768],
  fish: [10640, R.koiDeck + 40, -1150],
} as const satisfies Record<string, Vec3Tuple>;

const itemFoot = (spot: Vec3Tuple): Vec3Tuple => [spot[0], spot[1] - 32, spot[2]];

/**
 * Runout points past each item or orb dropoff. A leg ends once Wren is inside
 * the route finish gate (128u) of its spline end, wider than the pickup radius,
 * so a leg that collects on the way runs on past the spot to a floor point
 * further than that from it, in line with the approach (a bend before the
 * item lets the autopilot cut inside the gate). The next connector starts there.
 */
const RUNOUT = {
  wallpaper: foot(11960, R.turbineHub, 2620),
  gadget: foot(11580, P, 768),
  fish: foot(10530, R.koiDeck, -1030),
  relay: foot(11760, R.relay3, -2300),
  antenna: foot(10368, R.antennaTop, -304),
} as const satisfies Record<string, Vec3Tuple>;

/** Walkthrough connector splines, in story order. */
export const WALKTHROUGH_SPLINES = {
  // The finish comes in fast and heading north-east: swing wide with that momentum, then come back south to Plain.
  toPlain: [foot(FINISH_X, P, 0), foot(12080, P, 120), foot(12120, P, -200), foot(PLAIN_SPOT[0], P, PLAIN_SPOT[1])],
  toGrower: [foot(PLAIN_SPOT[0], P, PLAIN_SPOT[1]), foot(12080, P, -100), foot(12080, P, 500), foot(11800, P, 700)],
  // West of the mast, then east past the wallpaper.
  turbine: [...TURBINE_LINE_POINTS, foot(11660, R.turbineHub, 2600), itemFoot(ITEM_SPOTS.wallpaper), RUNOUT.wallpaper],
  turbineReturn: [
    RUNOUT.wallpaper,
    // Line up on the ramp's centre before dropping onto it: its top corners snag an off-centre hop.
    foot(11800, R.turbineHub, 2440),
    foot(11800, R.turbineHub, 2300),
    foot(11800, R.turbineLanding, 1900),
    foot(11800, R.turbineLanding, 1500),
    foot(11800, P, 880),
    foot(12050, P, 500),
    foot(12050, P, -100),
    foot(11440, P, -130),
  ],
  // From the commuter, where the interact leaves Wren, along the delivery line, then straight east through
  // the dropoff: dead on line, a hop's height stays inside the dropoff radius.
  relay: [
    foot(11380, P, -180),
    ...RELAY_POINTS.slice(1, 4),
    foot(11420, R.relay3, -2300),
    RELAY_POINTS[RELAY_POINTS.length - 1] ?? foot(11600, R.relay3, -2300),
    RUNOUT.relay,
  ],
  relayReturn: [
    RUNOUT.relay,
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
  // From Ada, where the interact leaves Wren, along the delivery line and past the dropoff.
  antenna: [foot(9990, F, -390), ...ANTENNA_POINTS.slice(1), RUNOUT.antenna],
  toVents: [
    RUNOUT.antenna,
    foot(10296, R.antennaTop, -150),
    foot(10200, F, -60),
    foot(9950, F, 250),
    foot(9900, F, 768),
  ],
  vents: [...VENTS_POINTS, foot(ITEM_SPOTS.gadget[0], P, ITEM_SPOTS.gadget[2]), RUNOUT.gadget],
  toMika: [RUNOUT.gadget, foot(12080, P, 560), foot(12080, P, -300), foot(11480, P, -700)],
  koi: [
    foot(11480, P, -700),
    foot(11330, P, -1000),
    foot(11160, P, -1120),
    foot(11060, 820, -1360),
    foot(10900, 660, -1380),
    foot(10700, 560, -1220),
    itemFoot(ITEM_SPOTS.fish),
    RUNOUT.fish,
  ],
  koiReturn: [
    RUNOUT.fish,
    foot(10660, R.koiDeck, -1250),
    foot(10660, R.koiReturn, -1420),
    foot(9720, R.koiReturn, -1420),
    foot(9696, R.koiReturn, -1324),
    foot(9696, R.rail, -1324),
    foot(9696, R.rail, -1100),
    // Straight on off the ladder top before turning: a bend there pulls the climb off the ladder's side.
    foot(9696, R.rail, -800),
    // Beside Dash, outside the sprint's start gate: entering it starts the timer, and it must not run during the talk.
    foot(9420, R.rail, -600),
  ],
  // From Dash, where the interact leaves Wren, into the sprint's start gate and along it.
  maglevSprint: [foot(9420, R.rail, -600), ...SPRINT_POINTS],
  // After the sprint (west tower top), back east along the deck to Plain, where the exit to the hub starts.
  sprintReturn: [
    foot(6320, R.rail, 0),
    foot(6600, R.rail, 0),
    foot(9500, R.rail, 0),
    foot(10400, F, 0),
    foot(WEAVE.entry[0], P, WEAVE.entry[1]),
    foot(WEAVE.apex[0], P, WEAVE.apex[1]),
    foot(PLAIN_SPOT[0], P, PLAIN_SPOT[1]),
  ],
} as const satisfies Record<string, readonly Vec3Tuple[]>;

/** Spline id of the path from Plain's spot to the hub exit trigger (`sh-exit-east`). */
export const EXIT_HUB_SPLINE_ID = `exit-${HUB_AREA_ID}`;

/** Exit to the hub: from Plain's spot north along the plaza's east side into `sh-exit-east`. Walkable, no hints. */
export const EXIT_HUB_POINTS: readonly Vec3Tuple[] = [
  foot(PLAIN_SPOT[0], P, PLAIN_SPOT[1]),
  foot(12100, P, -200),
  foot(12100, P, EXIT_EAST_Z[0] - 160),
  foot(S.turbinePlaza[1] - 48, P, (EXIT_EAST_Z[0] + EXIT_EAST_Z[1]) / 2),
];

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
    { id: EXIT_HUB_SPLINE_ID, points: [...EXIT_HUB_POINTS] },
    ...Object.entries(WALKTHROUGH_SPLINES).map(([key, points]) => ({ id: wtId(key), points: [...points] })),
    ...patrols,
  ];
}
