import type { AreaId, LevelInput } from '../../lib/contracts';
import { LAGOON_FLATTENER as F } from './lagoon-key.config';
import { EXIT_GATES, FAR_BEACH } from './lagoon-key.layout';
import type { Vec3 } from './lagoon-key.builders';

type SplineInput = NonNullable<LevelInput['splines']>[number];

/**
 * Route, delivery, patrol and walkthrough splines. Points sit at foot
 * height plus 8. Comments name the spline index that hints refer to.
 */

/** Hut to lighthouse door: run, jump, bhop, air-strafe, ladder, surf. */
export const FAST_LINE: Vec3[] = [
  [-3500, 16, 2328], // 0 spawn on the boardwalk: run
  [-1720, 16, 2328], // 1 first driftwood log: jump
  [-1500, 16, 2328], // 2 second log: jump
  [-1300, 8, 2328], // 3 off the boardwalk: bhop
  [1100, 8, 2328], // 4 over the dune crests
  [1500, 8, 2100], // 5 wide bend north: air-strafe
  [2300, 8, 1800], // 6
  [2600, 8, 1500], // 7 stop hopping
  [2600, 8, 1240], // 8
  [2600, 8, 620], // 9 ridge ladder base
  [2600, 520, 620], // 10 ladder top
  [2600, 520, 450], // 11 on the ridge: hop again
  [2450, 520, 150], // 12
  [1800, 520, 0], // 13 west edge
  [1600, 452, 0], // 14 onto the surf dune
  [800, 212, 0], // 15 off the surf dune
  [400, 8, 0], // 16 the flats
  [-1200, 8, -1000], // 17
  [-2250, 8, -2000], // 18 lighthouse door
];

/** Two semicircles of radius 850 joined by straights over the crests. Starts and ends at Dash. */
const LOOP_START: Vec3 = [-1250, 8, 2600];
export const DUNE_LOOP: Vec3[] = [
  LOOP_START, // 0 start gate
  [0, 8, 2600], // 1
  [1150, 8, 2600], // 2
  [1575, 8, 2486], // 3
  [1886, 8, 2175], // 4
  [2000, 8, 1750], // 5
  [1886, 8, 1325], // 6
  [1575, 8, 1014], // 7
  [1150, 8, 900], // 8
  [0, 8, 900], // 9
  [-1250, 8, 900], // 10
  [-1675, 8, 1014], // 11
  [-1986, 8, 1325], // 12
  [-2100, 8, 1750], // 13
  [-1986, 8, 2175], // 14
  [-1675, 8, 2486], // 15
  LOOP_START, // 16 finish gate
];

export const FIRST_ORB: Vec3[] = [
  [2600, 8, 2600],
  [2600, 8, 2200],
  [-2330, 8, -2000],
];

export const FERRY_NORTH: Vec3[] = [
  [400, 8, -3530],
  [400, 8, -2950],
  [-2330, 8, -2130],
];

export const FERRY_SOUTH: Vec3[] = [
  [1600, 8, 3340],
  [1600, 8, 2700],
  [-2330, 8, -1870],
];

const y = F.hoverY;
const B = FAR_BEACH;
const PATROL_WEST: Vec3[] = [
  [B.minX, y, B.minZ + 100],
  [B.minX + 700, y, B.minZ + 100],
  [B.minX + 700, y, B.maxZ - 100],
  [B.minX, y, B.maxZ - 100],
];
const PATROL_EAST: Vec3[] = [
  [B.maxX - 700, y, B.minZ],
  [B.maxX, y, B.minZ],
  [B.maxX, y, B.maxZ - 200],
  [B.maxX - 700, y, B.maxZ - 200],
];

/**
 * Walkthrough legs. Each starts where the previous one ends. Legs that must
 * run (not hop) from the start put a point close to point 0, so a hint at
 * index 1 fires at once: the autopilot marks index-0 hints as passed when it
 * resyncs off point 0. Legs that end at an NPC end within 32u of it.
 */
export const WT = {
  wake: [
    [-3500, 16, 2328],
    [-3320, 16, 2400], // Ada
  ],
  toDock: [
    [-3220, 16, 2380], // 0 where wake-up leaves the player beside Ada
    [-3000, 16, 2328], // 1
    [-1720, 16, 2328], // 2 first log: jump
    [-1500, 16, 2328], // 3 second log: jump
    [-1300, 8, 2328], // 4 bhop
    [1100, 8, 2328], // 5
    [1700, 8, 2250], // 6 stop hopping
    [2600, 8, 2100], // 7
    [2600, 8, 2400], // 8 dock gate
    [2600, 8, 2560], // 9 orb
    [2600, 8, 2680], // 10 past the orb: the runner stops up to 128u short of the end, by first-orb's start
  ],
  // The three deliveries, as the playthrough runner drives them. It stops 128u short of a leg's end,
  // so each line stops hopping about 700u out (point 2) and aims past its dropoff, at the lighthouse wall.
  firstOrb: [
    [2600, 8, 2600], // 0 orb
    [2600, 8, 2200], // 1
    [-1600, 8, -1378], // 2 stop hopping
    [-2420, 8, -2060], // 3 past the dropoff: the runner stops on it, inside the door trigger
  ],
  lampRoom: [
    [-2330, 8, -2000], // 0
    [-2300, 8, -1930], // 1 run
    [-2250, 8, -1700], // 2
    [-2600, 8, -1400], // 3
    [-2600, 8, -1788], // 4 ladder base
    [-2600, 1040, -1788], // 5 ladder top
    [-2600, 1032, -1860], // 6 clock ledge
    [-2760, 1032, -1870], // 7 clock, Ada: over 128u from the ladder top, so the runner stops on the gallery
  ],
  toRidge: [
    [-2760, 1032, -1870], // 0
    [-2740, 1032, -1740], // 1 off the gallery
    [-2700, 8, -1600], // 2
    [-1000, 8, -1250], // 3
    [480, 8, -1200], // 4 stop hopping
    [1684, 8, -1200], // 5 ridge west ladder
    [1684, 528, -1200], // 6
    [1900, 520, -1200], // 7
  ],
  turbine1: [
    [1800, 520, -1200], // 0 where to-ridge stops
    [1960, 520, -1200], // 1 run
    [2216, 520, -1200], // 2 ladder base
    [2216, 1168, -1200], // 3
    [2400, 1160, -1200], // 4 deck
    [2400, 1160, -960], // 5 deck edge
    [2400, 520, -760], // 6
  ],
  turbine2: [
    [2300, 520, -740], // 0 where turbine-1 lands
    [2460, 520, -730], // 1 run
    [2560, 520, -700], // 2
    [2866, 520, -700], // 3 ladder base
    [2866, 1168, -700],
    [3050, 1160, -700],
    [3050, 1160, -460],
    [3050, 520, -260],
  ],
  turbine3: [
    [2950, 520, -250], // 0 where turbine-2 lands
    [3100, 520, -300], // 1 run
    [3100, 520, -1300], // 2
    [3366, 520, -1300], // 3 ladder base
    [3366, 1168, -1300],
    [3550, 1160, -1300],
    [3550, 1160, -1060],
    [3550, 520, -860],
  ],
  toFilters: [
    [3420, 520, -900], // 0 where turbine-3 lands
    [2400, 520, 400], // 1
    [2200, 520, 560], // 2 off the ridge
    [2200, 8, 900], // 3
    [1000, 8, 2000], // 4
    [-900, 8, 2000], // 5 stop hopping
    [-2150, 8, 2000], // 6
    [-2230, 16, 2350], // 7 Ada on the boardwalk
  ],
  filter1: [
    [-2230, 16, 2350], // 0
    [-2290, 16, 2360], // 1 run
    [-3200, 16, 2440], // 2
    [-3200, 8, 2120], // 3 crouch-jump
    [-3200, 72, 1890], // 4 in the vent, against the back: the runner stops only once over the ledge
  ],
  filter2: [
    [-3200, 72, 1950], // 0
    [-3200, 72, 2000], // 1 run
    [-3200, 8, 2200], // 2
    [-2800, 16, 2440], // 3
    [-2800, 8, 2120], // 4 crouch-jump
    [-2800, 72, 1890], // 5 in the vent, against the back: the runner stops only once over the ledge
  ],
  filter3: [
    [-2800, 72, 1950], // 0
    [-2800, 72, 2000], // 1 run
    [-2800, 8, 2200], // 2
    [-2400, 16, 2440], // 3
    [-2400, 8, 2120], // 4 crouch-jump
    [-2400, 72, 1890], // 5 in the vent, against the back: the runner stops only once over the ledge
  ],
  toKite: [
    [-2400, 72, 1950], // 0
    [-2400, 72, 2000], // 1 run
    [-2400, 8, 2200], // 2
    [-1600, 8, 1800], // 3
    [-530, 8, 1135], // 4 kite owner
  ],
  kite: [
    [-500, 8, 1100], // beside the kite owner
    [-250, 56, 1350], // 1 crest one
    [300, 56, 1800], // 2 crest two
    [640, 8, 2260], // 3 landing: past the trigger, so the runner stops inside it
  ],
  toDash: [
    [700, 8, 2300], // 0 where kite-chase lands
    [640, 8, 2320], // 1 run
    [0, 8, 2500], // 2
    [-1250, 16, 2710], // 3 Dash
  ],
  duneLoop: [[-1250, 16, 2710], ...DUNE_LOOP, [-1100, 8, 2600]],
  toHut: [
    [-1200, 8, 2600], // 0 where the dune loop stops
    [-1280, 8, 2600], // 1 run
    [-3250, 16, 2600], // 2
    [-3280, 16, 2445], // 3 Ada
  ],
  toNorthPier: [
    [-3280, 16, 2445], // 0
    [-3600, 8, 2000], // 1
    [-3500, 8, 0], // 2
    [-1000, 8, -2700], // 3 stop hopping
    [400, 8, -2950], // 4
    [400, 8, -3590], // 5 past the orb, so the runner stops on it
  ],
  ferryNorth: [
    [400, 8, -3530], // 0 orb
    [400, 8, -2950], // 1
    [-1700, 8, -2319], // 2 stop hopping
    [-2443, 8, -2093], // 3 past the dropoff
  ],
  toMika: [
    [-2320, 8, -2130], // 0 where ferry-north stops
    [-2330, 8, -2070], // 1 run
    [-2350, 8, -1780], // 2
    [-2400, 8, -1650], // 3
    [-3090, 8, -1730], // 4 Mika
  ],
  guppy: [
    [-3090, 8, -1730], // 0
    [-1700, 8, 1700], // 1 stop hopping
    [-1700, 16, 2300], // 2
    [-1700, 8, 2780], // 3 running jump
    [-1700, 8, 3050], // 4 sandbar
    [-1700, 8, 3420], // 5 past the guppy, so the runner stops on it
  ],
  toSouthPier: [
    [-1700, 8, 3300], // 0 where glass-guppy stops
    [-1700, 8, 3240], // 1 run
    [-1700, 8, 2990], // 2 running jump back over the channel
    [-1600, 8, 2450], // 3 hop, south of the dune loop gate
    [1300, 8, 2450], // 4 stop hopping
    [1600, 8, 2650], // 5
    [1600, 8, 3390], // 6 past the orb, so the runner stops on it
  ],
  ferrySouth: [
    [1600, 8, 3340], // 0 orb
    [1600, 8, 2700], // 1
    [-1600, 8, -1021], // 2 stop hopping
    [-2420, 8, -2000], // 3 past the dropoff
  ],
  // Back to the dock after the last delivery: both orb ferry ends and the first orb end here.
  toPiers: [
    [-2330, 8, -1940], // 0 between where first-orb and ferry-south stop
    [2058, 8, 1657], // 1 stop hopping
    [2600, 8, 2100], // 2
    [2600, 8, 2520], // 3 through the dock gate; the runner stops about 128u short, south of the gate
  ],
} as const satisfies Record<string, readonly Vec3[]>;

export type WalkthroughSplineKey = keyof typeof WT;

/** Spline id for a walkthrough leg key: `wt-` plus the key in kebab-case. */
export function wtSplineId(key: WalkthroughSplineKey): string {
  return `wt-${key.replace(/[A-Z0-9]/g, (c) => `-${c.toLowerCase()}`)}`;
}

/**
 * Paths from the end of the walkthrough (through the dock gate) down each
 * exit pier into its area-exit trigger. The runner walks these, by id
 * `exit-<area>`, when leaving the hub. The gaps between piers are open sea,
 * so each line turns onto its pier on the sand.
 */
/** Where to-piers leaves the player: just south of the dock gate. */
const DOCK_EXIT_START: Vec3 = [2600, 8, 2420];
const PIER_TURN_Z = 2500;
const EXIT_TRIGGER_Z = 3420;
export const EXITS: readonly { area: AreaId; points: readonly Vec3[] }[] = EXIT_GATES.map((g) => ({
  area: g.area,
  points: [DOCK_EXIT_START, [g.x, 8, PIER_TURN_Z], [g.x, 8, EXIT_TRIGGER_Z]],
}));

const spline = (id: string, points: readonly Vec3[], closed = false): SplineInput => ({
  id,
  points: points.map((p): Vec3 => [p[0], p[1], p[2]]),
  closed,
});

export function lagoonSplines(): SplineInput[] {
  return [
    spline('fast-line', FAST_LINE),
    spline('dune-loop', DUNE_LOOP),
    spline('first-orb-line', FIRST_ORB),
    spline('ferry-north-line', FERRY_NORTH),
    spline('ferry-south-line', FERRY_SOUTH),
    spline('patrol-far-beach-west', PATROL_WEST, true),
    spline('patrol-far-beach-east', PATROL_EAST, true),
    ...(Object.keys(WT) as WalkthroughSplineKey[]).map((key) => spline(wtSplineId(key), WT[key])),
    ...EXITS.map((e) => spline(`exit-${e.area}`, e.points)),
  ];
}
