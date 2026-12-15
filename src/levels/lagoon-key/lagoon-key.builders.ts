import type { LevelInput, MaterialId } from '../../lib/contracts';

/** Procedural builders for Lagoon Key's repeated structures. */

export type Vec3 = [number, number, number];
export type BrushInput = LevelInput['brushes'][number];
export type LadderInput = NonNullable<LevelInput['ladders']>[number];
export type TriggerInput = NonNullable<LevelInput['triggers']>[number];

export interface BrushOptions {
  readonly id?: string;
  /** False makes it render-only decor. */
  readonly solid?: boolean;
  readonly tags?: readonly string[];
}

export function box(min: Vec3, max: Vec3, material: MaterialId, options: BrushOptions = {}): BrushInput {
  return {
    kind: 'aabb',
    min,
    max,
    material,
    ...(options.id === undefined ? {} : { id: options.id }),
    solid: options.solid ?? true,
    tags: [...(options.tags ?? [])],
  };
}

export function decor(min: Vec3, max: Vec3, material: MaterialId, tags: readonly string[] = []): BrushInput {
  return box(min, max, material, { solid: false, tags });
}

export function obb(center: Vec3, halfExtents: Vec3, rotation: Vec3, material: MaterialId, options: BrushOptions = {}): BrushInput {
  return {
    kind: 'obb',
    center,
    halfExtents,
    rotation,
    material,
    ...(options.id === undefined ? {} : { id: options.id }),
    solid: options.solid ?? true,
    tags: [...(options.tags ?? [])],
  };
}

/**
 * A dune crest: a prism running along Z with a flat top `topHalf` either
 * side of `centerX` at `height`, sides at `slopeDeg`, base buried `bury`
 * units into the sand. The flat top matters: a sharp apex wedges the hull.
 */
export function duneCrest(
  id: string,
  centerX: number,
  minZ: number,
  maxZ: number,
  shape: { readonly height: number; readonly slopeDeg: number; readonly topHalf: number; readonly bury: number },
): BrushInput {
  const rad = (shape.slopeDeg * Math.PI) / 180;
  const s = Math.sin(rad);
  const c = Math.cos(rad);
  const h = shape.height;
  return {
    kind: 'planes',
    id,
    material: 'sand',
    solid: true,
    tags: ['dune'],
    planes: [
      { normal: [-s, c, 0], dist: -s * (centerX - shape.topHalf) + c * h },
      { normal: [s, c, 0], dist: s * (centerX + shape.topHalf) + c * h },
      { normal: [0, 1, 0], dist: h },
      { normal: [0, -1, 0], dist: shape.bury },
      { normal: [0, 0, -1], dist: -minZ },
      { normal: [0, 0, 1], dist: maxZ },
    ],
  };
}

/** A ladder strip on a wall face. `facing` points away from the wall. */
export function ladder(id: string, min: Vec3, max: Vec3, facing: Vec3): LadderInput {
  return { id, min, max, facing };
}

export function eventTrigger(id: string, min: Vec3, max: Vec3, event: string): TriggerInput {
  return { id, kind: 'event', min, max, event };
}
