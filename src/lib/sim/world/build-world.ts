import {
  brushFromAABB,
  brushFromOrientedBox,
  cross,
  dot,
  vec3,
  World,
  type Brush,
  type LadderVolume,
  type Plane,
  type Vec3,
} from '@unsurf/cs-movement';
import type { Level, LevelBrush, LevelLadder, Vec3Tuple } from '../../contracts';
import { basisFromEulerYXZ } from '../../../utils/math/euler-basis';
import { PLANE_PARALLEL_EPSILON, PLANE_VERTEX_EPSILON } from './world.config';

const v = (t: readonly [number, number, number]): Vec3 => vec3(t[0], t[1], t[2]);

/** Intersection point of three planes, or null when two are parallel. */
function intersect3(a: Plane, b: Plane, c: Plane): Vec3 | null {
  const bc = cross(vec3(), b.normal, c.normal);
  const det = dot(a.normal, bc);
  if (Math.abs(det) < PLANE_PARALLEL_EPSILON) return null;
  const ca = cross(vec3(), c.normal, a.normal);
  const ab = cross(vec3(), a.normal, b.normal);
  return vec3(
    (a.dist * bc.x + b.dist * ca.x + c.dist * ab.x) / det,
    (a.dist * bc.y + b.dist * ca.y + c.dist * ab.y) / det,
    (a.dist * bc.z + b.dist * ca.z + c.dist * ab.z) / det,
  );
}

/** Convex brush from outward planes. Its AABB comes from the plane-intersection vertices. */
export function brushFromPlanes(planes: readonly { normal: Vec3Tuple; dist: number }[]): Brush {
  const normalized: Plane[] = planes.map((p) => {
    const len = Math.hypot(p.normal[0], p.normal[1], p.normal[2]);
    if (len === 0) throw new Error('planes brush has a zero-length normal');
    return { normal: vec3(p.normal[0] / len, p.normal[1] / len, p.normal[2] / len), dist: p.dist / len };
  });
  const min = vec3(Infinity, Infinity, Infinity);
  const max = vec3(-Infinity, -Infinity, -Infinity);
  let vertices = 0;
  for (let i = 0; i < normalized.length; i++) {
    for (let j = i + 1; j < normalized.length; j++) {
      for (let k = j + 1; k < normalized.length; k++) {
        const [a, b, c] = [normalized[i], normalized[j], normalized[k]];
        if (!a || !b || !c) continue;
        const p = intersect3(a, b, c);
        if (!p || !normalized.every((pl) => dot(pl.normal, p) <= pl.dist + PLANE_VERTEX_EPSILON)) continue;
        vertices++;
        min.x = Math.min(min.x, p.x);
        min.y = Math.min(min.y, p.y);
        min.z = Math.min(min.z, p.z);
        max.x = Math.max(max.x, p.x);
        max.y = Math.max(max.y, p.y);
        max.z = Math.max(max.z, p.z);
      }
    }
  }
  if (vertices < 4) throw new Error('planes brush is empty or unbounded');
  return { planes: normalized, min, max };
}

/** One level brush to a library brush. */
export function toLibraryBrush(brush: LevelBrush): Brush {
  switch (brush.kind) {
    case 'aabb':
      return brushFromAABB(v(brush.min), v(brush.max));
    case 'obb': {
      const basis = basisFromEulerYXZ(brush.rotation);
      return brushFromOrientedBox(v(brush.center), v(brush.halfExtents), v(basis.x), v(basis.y), v(basis.z));
    }
    case 'planes':
      return brushFromPlanes(brush.planes);
  }
}

export function toLadderVolume(ladder: LevelLadder): LadderVolume {
  return { ...brushFromAABB(v(ladder.min), v(ladder.max)), facing: v(ladder.facing) };
}

/** Collision world for a parsed level. Render-only brushes (`solid: false`) are skipped. */
export function buildWorld(level: Pick<Level, 'brushes' | 'ladders'>): World {
  const world = new World();
  world.solids = level.brushes.filter((b) => b.solid).map(toLibraryBrush);
  world.ladders = level.ladders.map(toLadderVolume);
  return world;
}
