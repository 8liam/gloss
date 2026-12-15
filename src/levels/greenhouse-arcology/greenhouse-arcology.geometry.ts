import type { LevelInput, MaterialId, Vec3Tuple } from '../../lib/contracts';
import { GA_ROOF_PITCH, GA_TERRACE } from './greenhouse-arcology.config';

type BrushInput = LevelInput['brushes'][number];
type LadderInput = NonNullable<LevelInput['ladders']>[number];

/**
 * Greenhouse Arcology geometry. Source units, Y-up, +X east, +Z north.
 *
 *   ground        y=0      lawn (west), atrium (south), fern garden (north)
 *   terraces A    y=64..256  four planter steps east along z=0, crouch-jump each
 *   tier 1        y=256    landing north to the first vine trellis
 *   tier 2 deck   y=512    misting deck, monstera balcony
 *   terraces B    y=576..704 three planter steps west along the deck
 *   canopy        y=960    radio mast, seed-vault shaft; the solar-glass roof falls west from its edge
 */
export const LAYOUT = {
  ground: { min: [-1400, -3000], max: [4600, 3600] },
  atrium: { xMin: 600, xMax: 4600, zMin: -3000, zMax: 1400 },
  terracesA: { faceX: 2600, endX: 4400, zMin: -400, zMax: 400, steps: 4 },
  tier1: { min: [3752, 400], max: [4400, 1400], top: 256 },
  tier2: { xMin: 1600, xMax: 4400, zMin: 1400, zMax: 2200, top: 512 },
  /** Seed-vault shaft down through the canopy's south-east corner to the vault on the garden floor. */
  shaft: { xMin: 1300, xMax: 1492, zMin: 1100, zMax: 1292 },
  terracesB: { faceX: 3000, zMin: 1400, zMax: 2200, steps: 3 },
  canopy: { xMin: 600, xMax: 1600, zMin: 1000, zMax: 2600, top: 960 },
  roof: { zMin: -1400, zMax: 2600 },
  /** Railed balcony corridor: a 120u-wide, 300u-long runway that fixes the takeoff to within about 22 degrees of north. */
  balcony: { xMin: 3700, xMax: 3820, zMax: 2500, rail: 16 },
  stalk: { xMin: 3840, xMax: 3880, zMax: 2480, top: 900 },
  /**
   * Leaf tip east of the balcony's heading. Leaving the corridor straight, the hull centre stays
   * within 16 degrees of north (x <= 3804 + 0.29 * north), so no leaf point closer than 550u north
   * can be reached without turning in the air.
   */
  leaf: { min: [3980, 2500], max: [4400, 2900], top: 192 },
  irrigationTower: { min: [2200, -1300], max: [2400, -1100], top: 448 },
  /** Plant-room glass across the east service corridor, so the garden only reaches the atrium around the west lawn. */
  plantRoom: { xMin: 4400, xMax: 4600, zMin: 1400, zMax: 1432 },
  shelf: { xMin: 1600, xMax: 1800, zMin: -1720, zMax: -1500, floor: 64, ceiling: 130, top: 200, wall: 16 },
  pier: { min: [-2000, -1700], max: [-1400, -1300] },
  envelope: { height: 1400, thickness: 32 },
} as const;

const SLAB = 32;
const LADDER_THICKNESS = 4;
const LADDER_OVERHANG = 16;
const RAIL_HEIGHT = 128;

function box(id: string, min: Vec3Tuple, max: Vec3Tuple, material: MaterialId, tags: string[] = [], solid = true): BrushInput {
  return { id, kind: 'aabb', min, max, material, tags, solid };
}

/** Ground slabs: lawn, atrium tiles, fern garden, and the pier back to Lagoon Key. */
function ground(): BrushInput[] {
  const { atrium, ground: g, pier } = LAYOUT;
  return [
    box('lawn', [g.min[0], -SLAB, g.min[1]], [atrium.xMin, 0, g.max[1]], 'grass'),
    box('atrium-floor', [atrium.xMin, -SLAB, atrium.zMin], [g.max[0], 0, atrium.zMax], 'tile', ['route']),
    box('fern-garden', [atrium.xMin, -SLAB, atrium.zMax], [g.max[0], 0, g.max[1]], 'grass'),
    box('pier', [pier.min[0], -SLAB, pier.min[1]], [pier.max[0], 0, pier.max[1]], 'wood'),
  ];
}

/** Planter steps of `rise` each, one per `depth`. Each box runs from the ground to its top so the sides read as planters. */
function steps(prefix: string, faces: readonly number[], toX: number, zMin: number, zMax: number, base: number): BrushInput[] {
  return faces.map((face, i) => {
    const top = base + GA_TERRACE.stepRise * (i + 1);
    const [x0, x1] = face < toX ? [face, toX] : [toX, face];
    return box(`${prefix}-${i + 1}`, [x0, base, zMin], [x1, top, zMax], 'wood', ['route']);
  });
}

/** X of each terrace face: east-going (A) or west-going (B). */
export function terraceFaces(firstFace: number, count: number, direction: 1 | -1): number[] {
  return Array.from({ length: count }, (_, i) => firstFace + direction * GA_TERRACE.stepDepth * i);
}

function terraces(): BrushInput[] {
  const { terracesA: a, tier1, tier2, terracesB: b } = LAYOUT;
  const facesA = terraceFaces(a.faceX, a.steps, 1);
  const facesB = terraceFaces(b.faceX, b.steps, -1);
  return [
    ...steps('terrace-a', facesA, a.endX, a.zMin, a.zMax, 0),
    box('tier-1', [tier1.min[0], 0, tier1.min[1]], [tier1.max[0], tier1.top, tier1.max[1]], 'wood', ['route']),
    ...steps('terrace-b', facesB, tier2.xMin, tier2.zMin, tier2.zMax, tier2.top),
  ];
}

/** Tier-2 misting deck with the railed monstera balcony off its north edge. */
function deck(): BrushInput[] {
  const { tier2: t, balcony, stalk } = LAYOUT;
  const rail = t.top + RAIL_HEIGHT;
  return [
    box('deck', [t.xMin, 0, t.zMin], [t.xMax, t.top, t.zMax], 'concrete', ['route']),
    box('deck-rail-west', [t.xMin, t.top, t.zMax - 16], [balcony.xMin, rail, t.zMax], 'glass'),
    box('deck-rail-east', [balcony.xMax, t.top, t.zMax - 16], [t.xMax, rail, t.zMax], 'glass'),
    box('monstera-balcony', [balcony.xMin, t.top - SLAB, t.zMax], [balcony.xMax, t.top, balcony.zMax], 'wood'),
    box('balcony-rail-west', [balcony.xMin - balcony.rail, t.top - SLAB, t.zMax], [balcony.xMin, rail, balcony.zMax], 'glass'),
    box('balcony-rail-east', [balcony.xMax, t.top - SLAB, t.zMax], [balcony.xMax + balcony.rail, rail, balcony.zMax], 'glass'),
    box('monstera-stalk', [stalk.xMin, 0, t.zMax], [stalk.xMax, stalk.top, stalk.zMax], 'foliage', ['landmark']),
  ];
}

/** Canopy block, built around the seed-vault shaft, and the solar-glass roof wedge that falls west from its edge (the descent surf). */
function canopyAndRoof(): BrushInput[] {
  const { canopy: c, roof, shaft: s } = LAYOUT;
  const pitch = (GA_ROOF_PITCH * Math.PI) / 180;
  const nx = -Math.sin(pitch);
  const ny = Math.cos(pitch);
  // Slope plane through the canopy edge (c.xMin, c.top): dot(n, p) = dist.
  const slopeDist = nx * c.xMin + ny * c.top;
  return [
    box('canopy-south', [c.xMin, 0, c.zMin], [c.xMax, c.top, s.zMin], 'glass', ['landmark']),
    box('canopy-north', [c.xMin, 0, s.zMax], [c.xMax, c.top, c.zMax], 'glass', ['landmark']),
    box('canopy-west', [c.xMin, 0, s.zMin], [s.xMin, c.top, s.zMax], 'glass', ['landmark']),
    box('canopy-east', [s.xMax, 0, s.zMin], [c.xMax, c.top, s.zMax], 'glass', ['landmark']),
    {
      id: 'solar-roof',
      kind: 'planes',
      planes: [
        { normal: [nx, ny, 0], dist: slopeDist },
        { normal: [1, 0, 0], dist: c.xMin },
        { normal: [0, -1, 0], dist: 0 },
        { normal: [0, 0, -1], dist: -roof.zMin },
        { normal: [0, 0, 1], dist: roof.zMax },
      ],
      material: 'glass',
      tags: ['surf', 'route', 'landmark'],
    },
  ];
}

/** The arcology's glass envelope around the ground, open on the west for the pier. */
function envelope(): BrushInput[] {
  const { ground: g, pier, envelope: e, plantRoom: r } = LAYOUT;
  const [x0, z0] = g.min;
  const [x1, z1] = g.max;
  const t = e.thickness;
  const h = e.height;
  return [
    box('envelope-south', [x0 - t, 0, z0 - t], [x1 + t, h, z0], 'glass', ['landmark']),
    box('envelope-north', [x0 - t, 0, z1], [x1 + t, h, z1 + t], 'glass', ['landmark']),
    box('envelope-east', [x1, 0, z0], [x1 + t, h, z1], 'glass', ['landmark']),
    box('envelope-west-south', [x0 - t, 0, z0], [x0, h, pier.min[1]], 'glass', ['landmark']),
    box('envelope-west-north', [x0 - t, 0, pier.max[1]], [x0, h, z1], 'glass', ['landmark']),
    box('plant-room-glass', [r.xMin, 0, r.zMin], [r.xMax, h, r.zMax], 'glass'),
  ];
}

/** Gate structures for the side quests. */
function gates(): BrushInput[] {
  const { irrigationTower: t, shelf: s, leaf } = LAYOUT;
  return [
    box('irrigation-tower', [t.min[0], 0, t.min[1]], [t.max[0], t.top, t.max[1]], 'metal', ['landmark']),
    // Low planter shelf: a through-duct 66u tall whose floor sits 64u up. Only a ducked hull fits, and only a crouch-jump reaches.
    box('shelf-base', [s.xMin, 0, s.zMin], [s.xMax, s.floor, s.zMax], 'wood'),
    box('shelf-planter', [s.xMin, s.ceiling, s.zMin], [s.xMax, s.top, s.zMax], 'grass'),
    box('shelf-side-west', [s.xMin, s.floor, s.zMin], [s.xMin + s.wall, s.ceiling, s.zMax], 'wood'),
    box('shelf-side-east', [s.xMax - s.wall, s.floor, s.zMin], [s.xMax, s.ceiling, s.zMax], 'wood'),
    box('monstera-leaf', [leaf.min[0], leaf.top - SLAB, leaf.min[1]], [leaf.max[0], leaf.top, leaf.max[1]], 'foliage', ['landmark']),
  ];
}

/** Render-only dressing: vines on the trellis walls, solar panels, misting towers, bonsai planters. */
function decor(): BrushInput[] {
  const { tier2: t, canopy: c, shaft: s } = LAYOUT;
  return [
    box('vines-trellis-1', [3980, 256, t.zMin - 8], [4220, t.top, t.zMin - 2], 'foliage', [], false),
    box('vines-trellis-2', [c.xMax + 2, 704, 1980], [c.xMax + 8, c.top, 2220], 'foliage', [], false),
    box('vines-shaft', [s.xMin + 2, 0, s.zMin + 10], [s.xMin + 8, c.top, s.zMax - 10], 'foliage', [], false),
    box('canopy-solar-panels', [700, c.top + 200, 1100], [1500, c.top + 216, 2500], 'glass', ['landmark'], false),
    box('misting-tower-north', [2168, 0, 1068], [2232, 640, 1132], 'metal', ['landmark']),
    box('misting-tower-south', [868, 0, -1932], [932, 640, -1868], 'metal', ['landmark']),
    box('radio-mast', [1030, c.top, 2430], [1070, c.top + 320, 2470], 'metal', ['landmark']),
    box('vault-fans', [s.xMin + 20, 0, s.zMax - 10], [s.xMax - 20, 24, s.zMax], 'metal', [], false),
  ];
}

export const brushes: BrushInput[] = [...ground(), ...terraces(), ...deck(), ...canopyAndRoof(), ...envelope(), ...gates(), ...decor()];

/** Thin ladder volumes flush with their walls, running LADDER_OVERHANG above the top floor. */
function ladder(id: string, x: [number, number], y: [number, number], z: [number, number], facing: Vec3Tuple): LadderInput {
  return { id, min: [x[0], y[0], z[0]], max: [x[1], y[1] + LADDER_OVERHANG, z[1]], facing };
}

const { tier1, tier2, shaft, canopy, irrigationTower } = LAYOUT;
/** Z span of the vault ladder: the whole west wall bar a 10u margin, so any touch on that wall grabs it. */
const VAULT_LADDER_Z = [shaft.zMin + 10, shaft.zMax - 10] as const;
/** Top terrace (B3) floor. */
const TIER3_TOP = tier2.top + GA_TERRACE.stepRise * LAYOUT.terracesB.steps;

export const ladders: LadderInput[] = [
  ladder('trellis-1', [4068, 4132], [tier1.top, tier2.top], [tier2.zMin - LADDER_THICKNESS, tier2.zMin], [0, 0, -1]),
  ladder('trellis-2', [canopy.xMax, canopy.xMax + LADDER_THICKNESS], [TIER3_TOP, canopy.top], [2068, 2132], [1, 0, 0]),
  // On the shaft's west wall: a drop from the north falls clear of it, and the climb out tops onto the canopy.
  ladder('vault-shaft', [shaft.xMin, shaft.xMin + LADDER_THICKNESS], [0, canopy.top], [VAULT_LADDER_Z[0], VAULT_LADDER_Z[1]], [1, 0, 0]),
  // The tower's whole north face bar a 10u margin, so any touch on that face grabs it.
  ladder('irrigation', [irrigationTower.min[0] + 10, irrigationTower.max[0] - 10], [0, irrigationTower.top], [irrigationTower.max[1], irrigationTower.max[1] + LADDER_THICKNESS], [0, 0, 1]),
];

export { TIER3_TOP };
