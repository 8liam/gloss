import type { LevelInput, MaterialId, Vec3Tuple } from '../../lib/contracts';
import { SKYRAIL_GEOMETRY as G } from './skyrail-heights.config';

/**
 * Procedural builders for Skyrail Heights. Every helper returns plain level
 * data. Axes: X runs along the Heights (west to east), Z is across, Y is up.
 */

export type BrushInput = LevelInput['brushes'][number];
export type LadderInput = NonNullable<LevelInput['ladders']>[number];
export type Axis = 'x' | 'z';

interface BrushOptions {
  readonly tags?: readonly string[];
  readonly solid?: boolean;
}

export function box(id: string, min: Vec3Tuple, max: Vec3Tuple, material: MaterialId, options: BrushOptions = {}): BrushInput {
  return { id, kind: 'aabb', min, max, material, solid: options.solid ?? true, tags: [...(options.tags ?? [])] };
}

/** Render-only box. */
export function decor(id: string, min: Vec3Tuple, max: Vec3Tuple, material: MaterialId, tags: readonly string[] = []): BrushInput {
  return box(id, min, max, material, { solid: false, tags });
}

/** A building: a solid block from the street up to its roof top. */
export function building(
  id: string,
  x: readonly [number, number],
  z: readonly [number, number],
  top: number,
  material: MaterialId,
  tags: readonly string[] = [],
): BrushInput {
  return box(id, [x[0], G.streetY, z[0]], [x[1], top, z[1]], material, { tags });
}

/** A slab floating in the air (rail deck, catwalk, balcony), `G.slab` thick under `top`. */
export function slab(
  id: string,
  x: readonly [number, number],
  z: readonly [number, number],
  top: number,
  material: MaterialId,
  tags: readonly string[] = [],
): BrushInput {
  return box(id, [x[0], top - G.slab, z[0]], [x[1], top, z[1]], material, { tags });
}

/**
 * A wedge ramp (convex planes brush). Along `axis` it rises from `low` (the
 * coordinate where the top is at `yLow`) to `high` (top at `yHigh`); `low`
 * may be greater than `high` for a ramp that rises toward -axis. The bottom
 * is flat at `yLow`, the high end is a vertical face. `span` is the extent
 * on the other horizontal axis.
 */
export function ramp(
  id: string,
  axis: Axis,
  low: number,
  high: number,
  yLow: number,
  yHigh: number,
  span: readonly [number, number],
  material: MaterialId,
  tags: readonly string[] = [],
): BrushInput {
  const d = Math.sign(high - low);
  const k = (yHigh - yLow) / Math.abs(high - low);
  const along = (a: number): Vec3Tuple => (axis === 'x' ? [a, 0, 0] : [0, 0, a]);
  const across = (a: number): Vec3Tuple => (axis === 'x' ? [0, 0, a] : [a, 0, 0]);
  const slope = along(-k * d);
  return {
    id,
    kind: 'planes',
    material,
    solid: true,
    tags: [...tags],
    planes: [
      { normal: [0, -1, 0], dist: -yLow },
      { normal: [slope[0], 1, slope[2]], dist: yLow - k * d * low },
      { normal: along(d), dist: d * high },
      { normal: across(-1), dist: -span[0] },
      { normal: across(1), dist: span[1] },
    ],
  };
}

/** Thin ladder volume flush with a wall face, running 16u past the top floor. */
export function ladder(id: string, min: Vec3Tuple, max: Vec3Tuple, facing: Vec3Tuple): LadderInput {
  return { id, min, max, facing };
}

/**
 * Bubble trail: a column of small render-only glass cubes rising at each
 * point, so the line reads from a distance. Tagged 'bubble-trail' and 'route'.
 */
export function bubbleTrail(prefix: string, points: readonly Vec3Tuple[]): BrushInput[] {
  const sizes = [10, 7, 5] as const;
  return points.flatMap((p, i) =>
    sizes.map((s, j) => {
      const y = p[1] + 72 + j * 44;
      const x = p[0] + (j % 2 === 0 ? 6 : -6);
      return decor(`${prefix}-${i}-${j}`, [x - s, y - s, p[2] - s], [x + s, y + s, p[2] + s], 'glass', ['bubble-trail', 'route']);
    }),
  );
}

/** Gloss streak: a thin render-only stripe laid on a roof along X, tagged 'route'. */
export function streakX(id: string, x: readonly [number, number], z: number, top: number): BrushInput {
  return decor(id, [x[0], top, z - 12], [x[1], top + 1, z + 12], 'glossy-plastic', ['route']);
}

/** Gloss streak along Z. */
export function streakZ(id: string, z: readonly [number, number], x: number, top: number): BrushInput {
  return decor(id, [x - 12, top, z[0]], [x + 12, top + 1, z[1]], 'glossy-plastic', ['route']);
}

/** A point at foot height on a floor whose top is `top`. */
export function foot(x: number, top: number, z: number): Vec3Tuple {
  return [x, top + G.footLift, z];
}
