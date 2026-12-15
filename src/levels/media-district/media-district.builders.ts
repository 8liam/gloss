import type { LevelInput, MaterialId } from '../../lib/contracts';
import { MD_SLAB } from './media-district.config';

export type BrushInput = LevelInput['brushes'][number];
export type LadderInput = NonNullable<LevelInput['ladders']>[number];
export type Vec3 = [number, number, number];

/** XZ rectangle: [minX, maxX, minZ, maxZ]. */
export type Rect = readonly [number, number, number, number];

interface BrushOptions {
  readonly solid?: boolean;
  readonly tags?: string[];
}

/** Axis-aligned box from an XZ rectangle and a Y span. */
export function box(id: string, rect: Rect, y0: number, y1: number, material: MaterialId, options: BrushOptions = {}): BrushInput {
  const [x0, x1, z0, z1] = rect;
  return { id, kind: 'aabb', min: [x0, y0, z0], max: [x1, y1, z1], material, ...options };
}

/** Walkable floor: a slab whose top is at `top`. */
export function slab(id: string, rect: Rect, top: number, material: MaterialId, options: BrushOptions = {}): BrushInput {
  return box(id, rect, top - MD_SLAB, top, material, options);
}

/** 60 degree surf ramp tilt, from the fixture course that the autopilot is proven on. */
const SURF_ANGLE = 60;
/** Ramp slab half sizes: [along the line, thickness, across the face]. */
const SURF_HALF: Vec3 = [500, 16, 360];
/** Ramp centre relative to the deck edge it leaves from: forward, down, across (toward -Z of the line). */
const SURF_OFFSET = { forward: 500, down: 280, across: -108.5 } as const;

/**
 * A billboard surf ramp leaving a deck edge at `edgeX` (travel +X), for a
 * line running at `lineZ` with floor top `deckY`. The face tilts toward -Z,
 * so the player rides it on the +Z side and slides down toward -Z. Copied
 * from the fixture course geometry and scaled only in position.
 */
export function surfRamp(id: string, edgeX: number, deckY: number, lineZ: number, material: MaterialId = 'screen'): BrushInput {
  return {
    id,
    kind: 'obb',
    center: [edgeX + SURF_OFFSET.forward, deckY - SURF_OFFSET.down, lineZ + SURF_OFFSET.across],
    halfExtents: [...SURF_HALF],
    rotation: [-SURF_ANGLE, 0, 0],
    material,
    tags: ['surf', 'landmark'],
  };
}

/** Spline points for riding `surfRamp(edgeX, deckY, lineZ)`: on the face, then off its end. */
export function surfLinePoints(edgeX: number, deckY: number, lineZ: number): Vec3[] {
  return [
    [edgeX + 100, deckY - 60, lineZ],
    [edgeX + 900, deckY - 300, lineZ],
  ];
}

/** Ladder flush against a wall face. `faceX` is the wall plane, `facing` points away from it (+1 or -1 in X). */
export function ladderX(id: string, faceX: number, facing: 1 | -1, z: number, y0: number, topFloor: number): LadderInput {
  const x0 = facing === -1 ? faceX - 4 : faceX;
  return { id, min: [x0, y0, z - 32], max: [x0 + 4, topFloor + 16, z + 32], facing: [facing, 0, 0] };
}

/** Ladder flush against a wall face at `faceZ`, facing +Z or -Z. */
export function ladderZ(id: string, faceZ: number, facing: 1 | -1, x: number, y0: number, topFloor: number): LadderInput {
  const z0 = facing === -1 ? faceZ - 4 : faceZ;
  return { id, min: [x - 32, y0, z0], max: [x + 32, topFloor + 16, z0 + 4], facing: [0, 0, facing] };
}

/** Decorative glass orb: an octahedron that the renderer rounds off. Never solid. */
export function orb(id: string, centre: Vec3, radius: number, material: MaterialId = 'glass'): BrushInput {
  const [cx, cy, cz] = centre;
  const planes = [-1, 1].flatMap((sx) =>
    [-1, 1].flatMap((sy) =>
      [-1, 1].map((sz) => {
        const normal: Vec3 = [sx, sy, sz];
        return { normal, dist: sx * cx + sy * cy + sz * cz + radius };
      }),
    ),
  );
  return { id, kind: 'planes', planes, material, solid: false, tags: ['orb'] };
}
