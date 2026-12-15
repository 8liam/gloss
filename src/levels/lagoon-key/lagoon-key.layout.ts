import type { AreaId, MaterialId } from '../../lib/contracts';

/**
 * Anchor positions shared by geometry, entities and splines. X runs east,
 * Z runs south (the map in docs/levels/lagoon-key.md has north up), Y up.
 * The island is one sand slab; everything else stands on it.
 */
export const ISLAND = { minX: -4096, maxX: 4096, minZ: -3072, maxZ: 2816 } as const;

export const HUT = { minX: -3900, maxX: -3640, minZ: 2180, maxZ: 2480, height: 200 } as const;

export const BOARDWALK = { minX: -3600, maxX: -1400, minZ: 2200, maxZ: 2456 } as const;

/** Driftwood logs at the end of the boardwalk, where only the run-in crosses. */
export const LOG_XS = [-1660, -1440] as const;
export const LOG = { minZ: 2200, maxZ: 2456, thickness: 32 } as const;

/** Filter vents north of the boardwalk. Each opening faces the boardwalk (+Z). */
export const VENT_XS = [-3200, -2800, -2400] as const;
export const VENT = { backZ: 1840, ledgeBackZ: 1880, frontZ: 2020, halfOpening: 64, wall: 48 } as const;

/** Dune crests run north-south across the fast line and the dune loop. */
export const DUNE_XS = [-800, -250, 300, 850] as const;
export const DUNE = { minZ: 900, maxZ: 2700 } as const;

/** Turbine ridge: a grassy plateau. The surf dune runs down its west flank. */
export const RIDGE = { minX: 1700, maxX: 3800, minZ: -1800, maxZ: 600 } as const;
export const RIDGE_LADDER_SOUTH = { x: 2600, z: RIDGE.maxZ } as const;
export const RIDGE_LADDER_WEST = { x: RIDGE.minX, z: -1200 } as const;

/** Wind turbines on the ridge. Ladders on the west face of each tower. */
export const TURBINES = [
  { n: 1, x: 2300, z: -1200 },
  { n: 2, x: 2950, z: -700 },
  { n: 3, x: 3450, z: -1300 },
] as const;
export const TURBINE = { halfTower: 64, deckEast: 256, deckHalfZ: 160 } as const;

/**
 * The surf dune: the fixture course's proven 60-degree ramp, mirrored to run
 * west (-X) off the ridge's west edge and down to the flats.
 */
export const SURF_DUNE = { centerX: 1200, centerY: 232, centerZ: -108.5, halfX: 500, halfY: 16, halfZ: 360, angle: 60 } as const;

/** Lighthouse on the north-west headland. Ladder on the south face, door on the east. */
export const LIGHTHOUSE = { minX: -2792, maxX: -2408, minZ: -2192, maxZ: -1808 } as const;
export const LAMP_ROOM = { minX: -2680, maxX: -2520, minZ: -2112, maxZ: -1952, height: 256 } as const;
export const LIGHTHOUSE_LADDER_X = -2600;

/** Hub aquarium beside the lighthouse, where rescued fish appear. */
export const AQUARIUM = { minX: -3300, maxX: -2900, minZ: -2150, maxZ: -1850, height: 192 } as const;

/** Dock gate and the terminal piers on the south-east shore. */
export const DOCK_GATE = { x: 2600, z: 2300, halfWidth: 160, pillar: 80, height: 256 } as const;
export const PIER = { halfWidth: 96, endZ: 3500, deck: 16 } as const;
export const EXIT_TRIGGER = { minZ: 3380, maxZ: 3460, height: 200 } as const;

/** One pier per other area, each with its own gate silhouette. */
export const EXIT_GATES: readonly { area: AreaId; x: number; material: MaterialId; height: number; width: number }[] = [
  { area: 'aquarium-plaza', x: 2200, material: 'glass', height: 320, width: 160 },
  { area: 'skyrail-heights', x: 2600, material: 'chrome', height: 512, width: 96 },
  { area: 'greenhouse-arcology', x: 3000, material: 'foliage', height: 288, width: 176 },
  { area: 'media-district', x: 3400, material: 'screen', height: 256, width: 192 },
  { area: 'the-cloud', x: 3800, material: 'cloud', height: 640, width: 128 },
];

/** Ferry piers for the orb ferry. */
export const NORTH_PIER = { x: 400, endZ: -3600 } as const;
export const SOUTH_PIER = { x: 1600, endZ: 3400 } as const;

/** Glass guppy sandbar, across a channel only a running jump clears. */
export const SANDBAR = { minX: -2000, maxX: -1400, minZ: 2944, maxZ: 3456 } as const;

/** Far beach north of the ridge, where Flatteners patrol after chapter 1. */
export const FAR_BEACH = { minX: 2200, maxX: 3800, minZ: -2900, maxZ: -2200 } as const;
