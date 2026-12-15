import type { LevelBrush } from '../../contracts';
import type { BrushFace, Vec3 } from './render.types';

/** Hull points closer than this merge; plane tests use it as slack. Source units. */
const PLANE_EPSILON = 1e-3;
const DEG = Math.PI / 180;

/** Corner i has bit0 = +x, bit1 = +y, bit2 = +z. Faces wind counter-clockwise seen from outside. */
const BOX_FACES: readonly (readonly [number, number, number, number])[] = [
  [1, 3, 7, 5],
  [0, 4, 6, 2],
  [2, 6, 7, 3],
  [0, 1, 5, 4],
  [4, 5, 7, 6],
  [0, 2, 3, 1],
];
const BOX_NORMALS: readonly Vec3[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

/** Row-major 3x3 rotation. */
type Mat3 = readonly [number, number, number, number, number, number, number, number, number];

/**
 * OBB rotation: Euler degrees [x, y, z] in YXZ order, the same reading as
 * three's Euler('YXZ') in the engine mesher and the sim's collision builder.
 * The matrix is Ry * Rx * Rz.
 */
export function obbMatrix(rotation: readonly [number, number, number]): Mat3 {
  const [ax, ay, az] = rotation;
  const cx = Math.cos(ax * DEG);
  const sx = Math.sin(ax * DEG);
  const cy = Math.cos(ay * DEG);
  const sy = Math.sin(ay * DEG);
  const cz = Math.cos(az * DEG);
  const sz = Math.sin(az * DEG);
  return [
    cy * cz + sy * sx * sz,
    cz * sy * sx - cy * sz,
    cx * sy,
    cx * sz,
    cx * cz,
    -sx,
    cy * sx * sz - cz * sy,
    sy * sz + cy * cz * sx,
    cy * cx,
  ];
}

function apply(m: Mat3, v: Vec3): Vec3 {
  return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
}

function boxFaces(center: Vec3, half: Vec3, rotation: Mat3 | null): BrushFace[] {
  const corners: Vec3[] = Array.from({ length: 8 }, (_, i) => {
    const local: Vec3 = [i & 1 ? half[0] : -half[0], i & 2 ? half[1] : -half[1], i & 4 ? half[2] : -half[2]];
    const turned = rotation ? apply(rotation, local) : local;
    return [turned[0] + center[0], turned[1] + center[1], turned[2] + center[2]];
  });
  return BOX_FACES.map((idx, f) => {
    const n = BOX_NORMALS[f] ?? [0, 1, 0];
    return {
      verts: idx.map((i) => corners[i] ?? [0, 0, 0]),
      normal: rotation ? apply(rotation, n) : n,
    };
  });
}

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Convex hull of a plane brush: intersect every plane triple, keep points inside all planes, wind each face. */
function planeFaces(planes: readonly { normal: readonly [number, number, number]; dist: number }[]): BrushFace[] {
  const ps = planes.map((p) => {
    const len = Math.hypot(p.normal[0], p.normal[1], p.normal[2]);
    return { n: [p.normal[0] / len, p.normal[1] / len, p.normal[2] / len] as Vec3, d: p.dist / len };
  });
  const points: Vec3[] = [];
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      for (let k = j + 1; k < ps.length; k++) {
        const a = ps[i];
        const b = ps[j];
        const c = ps[k];
        if (!a || !b || !c) continue;
        const bc = cross(b.n, c.n);
        const det = dot(a.n, bc);
        if (Math.abs(det) < PLANE_EPSILON) continue;
        const ca = cross(c.n, a.n);
        const ab = cross(a.n, b.n);
        const p: Vec3 = [
          (bc[0] * a.d + ca[0] * b.d + ab[0] * c.d) / det,
          (bc[1] * a.d + ca[1] * b.d + ab[1] * c.d) / det,
          (bc[2] * a.d + ca[2] * b.d + ab[2] * c.d) / det,
        ];
        const inside = ps.every((q) => dot(q.n, p) <= q.d + PLANE_EPSILON);
        const fresh = !points.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) < PLANE_EPSILON);
        if (inside && fresh) points.push(p);
      }
    }
  }
  const faces: BrushFace[] = [];
  for (const plane of ps) {
    const on = points.filter((p) => Math.abs(dot(plane.n, p) - plane.d) < PLANE_EPSILON * 10);
    if (on.length < 3) continue;
    const centroid: Vec3 = [0, 0, 0];
    for (const p of on) {
      centroid[0] += p[0] / on.length;
      centroid[1] += p[1] / on.length;
      centroid[2] += p[2] / on.length;
    }
    const first = sub(on[0] ?? centroid, centroid);
    const ulen = Math.hypot(first[0], first[1], first[2]) || 1;
    const u: Vec3 = [first[0] / ulen, first[1] / ulen, first[2] / ulen];
    const v = cross(plane.n, u);
    const angle = (p: Vec3): number => {
      const d = sub(p, centroid);
      return Math.atan2(dot(d, v), dot(d, u));
    };
    faces.push({ verts: [...on].sort((p, q) => angle(p) - angle(q)), normal: plane.n });
  }
  return faces;
}

/** A brush's faces in Source units. */
export function brushFaces(brush: LevelBrush): BrushFace[] {
  switch (brush.kind) {
    case 'aabb': {
      const center: Vec3 = [(brush.min[0] + brush.max[0]) / 2, (brush.min[1] + brush.max[1]) / 2, (brush.min[2] + brush.max[2]) / 2];
      const half: Vec3 = [(brush.max[0] - brush.min[0]) / 2, (brush.max[1] - brush.min[1]) / 2, (brush.max[2] - brush.min[2]) / 2];
      return boxFaces(center, half, null);
    }
    case 'obb':
      return boxFaces([...brush.center], [...brush.halfExtents], obbMatrix(brush.rotation));
    case 'planes':
      return planeFaces(brush.planes);
  }
}
