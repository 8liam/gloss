import { BufferGeometry, Euler, Float32BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three/webgpu';
import { toMetres, type LevelBrush } from '../../contracts';
import { MESHING_CONFIG } from './meshing.config';

/** One convex polygon, vertices counter-clockwise seen from outside, in metres. */
interface Face {
  readonly verts: readonly Vector3[];
  readonly normal: Vector3;
  /** Points used for UV projection (local space for oriented boxes so stripes follow the ramp). */
  readonly uvVerts: readonly Vector3[];
  readonly uvNormal: Vector3;
}

const BOX_FACES: readonly (readonly [number, number, number, number])[] = [
  [1, 3, 7, 5], // +x
  [0, 4, 6, 2], // -x
  [2, 6, 7, 3], // +y
  [0, 1, 5, 4], // -y
  [4, 5, 7, 6], // +z
  [0, 2, 3, 1], // -z
];
const BOX_NORMALS: readonly Vector3[] = [
  new Vector3(1, 0, 0),
  new Vector3(-1, 0, 0),
  new Vector3(0, 1, 0),
  new Vector3(0, -1, 0),
  new Vector3(0, 0, 1),
  new Vector3(0, 0, -1),
];

/** Corner i has bit0 = +x, bit1 = +y, bit2 = +z. */
function boxCorners(half: Vector3): Vector3[] {
  return Array.from({ length: 8 }, (_, i) => new Vector3(i & 1 ? half.x : -half.x, i & 2 ? half.y : -half.y, i & 4 ? half.z : -half.z));
}

function boxFaces(center: Vector3, half: Vector3, rotation: Quaternion, uvInLocal: boolean): Face[] {
  const local = boxCorners(half);
  const world = local.map((c) => c.clone().applyQuaternion(rotation).add(center));
  return BOX_FACES.map((idx, f) => {
    const n = BOX_NORMALS[f] ?? new Vector3(0, 1, 0);
    const pick = (arr: Vector3[]): Vector3[] => idx.map((i) => arr[i] ?? new Vector3());
    return {
      verts: pick(world),
      normal: n.clone().applyQuaternion(rotation),
      uvVerts: uvInLocal ? pick(local) : pick(world),
      uvNormal: uvInLocal ? n : n.clone().applyQuaternion(rotation),
    };
  });
}

/**
 * OBB rotation reading: Euler degrees [x, y, z] applied in YXZ order
 * (yaw about Y first, then pitch about X, then roll about Z), as three's
 * Euler('YXZ'). The sim's collision builder must read it the same way.
 */
export function obbQuaternion(rotation: readonly [number, number, number]): Quaternion {
  const [x, y, z] = rotation;
  return new Quaternion().setFromEuler(new Euler(MathUtils.degToRad(x), MathUtils.degToRad(y), MathUtils.degToRad(z), 'YXZ'));
}

interface Plane {
  readonly n: Vector3;
  readonly d: number;
}

/** Convex hull of a plane brush: intersect every plane triple, keep points inside all planes, wind per face. */
function planeFaces(planes: readonly { normal: readonly [number, number, number]; dist: number }[]): Face[] {
  const eps = MESHING_CONFIG.planeEpsilon;
  const ps: Plane[] = planes.map((p) => {
    const n = new Vector3(p.normal[0], p.normal[1], p.normal[2]);
    const len = n.length();
    return { n: n.divideScalar(len), d: p.dist / len };
  });
  const points: Vector3[] = [];
  const cross = new Vector3();
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      for (let k = j + 1; k < ps.length; k++) {
        const a = ps[i];
        const b = ps[j];
        const c = ps[k];
        if (!a || !b || !c) continue;
        const det = a.n.dot(cross.copy(b.n).cross(c.n));
        if (Math.abs(det) < eps) continue;
        const p = new Vector3()
          .addScaledVector(new Vector3().copy(b.n).cross(c.n), a.d)
          .addScaledVector(new Vector3().copy(c.n).cross(a.n), b.d)
          .addScaledVector(new Vector3().copy(a.n).cross(b.n), c.d)
          .divideScalar(det);
        if (ps.every((q) => q.n.dot(p) <= q.d + eps) && !points.some((o) => o.distanceToSquared(p) < eps * eps)) points.push(p);
      }
    }
  }
  const faces: Face[] = [];
  for (const plane of ps) {
    const on = points.filter((p) => Math.abs(plane.n.dot(p) - plane.d) < eps * 10);
    if (on.length < 3) continue;
    const centroid = on.reduce((acc, p) => acc.add(p), new Vector3()).divideScalar(on.length);
    const u = new Vector3().subVectors(on[0] ?? centroid, centroid).normalize();
    const v = new Vector3().crossVectors(plane.n, u);
    const sorted = [...on].sort((p, q) => {
      const dp = new Vector3().subVectors(p, centroid);
      const dq = new Vector3().subVectors(q, centroid);
      return Math.atan2(dp.dot(v), dp.dot(u)) - Math.atan2(dq.dot(v), dq.dot(u));
    });
    const metres = sorted.map((p) => p.clone().multiplyScalar(toMetres(1)));
    faces.push({ verts: metres, normal: plane.n.clone(), uvVerts: metres, uvNormal: plane.n.clone() });
  }
  return faces;
}

function brushFaces(brush: LevelBrush): Face[] {
  switch (brush.kind) {
    case 'aabb': {
      const min = new Vector3(...brush.min).multiplyScalar(toMetres(1));
      const max = new Vector3(...brush.max).multiplyScalar(toMetres(1));
      const center = min.clone().add(max).multiplyScalar(0.5);
      const half = max.clone().sub(min).multiplyScalar(0.5);
      return boxFaces(center, half, new Quaternion(), false).map((f) => ({ ...f, uvVerts: f.verts }));
    }
    case 'obb': {
      const center = new Vector3(...brush.center).multiplyScalar(toMetres(1));
      const half = new Vector3(...brush.halfExtents).multiplyScalar(toMetres(1));
      return boxFaces(center, half, obbQuaternion(brush.rotation), true);
    }
    case 'planes':
      return planeFaces(brush.planes);
  }
}

/** Box projection by dominant normal axis; UVs are metres so patterns keep a constant world scale. */
function projectUv(p: Vector3, n: Vector3): [number, number] {
  const ax = Math.abs(n.x);
  const ay = Math.abs(n.y);
  const az = Math.abs(n.z);
  if (ay >= ax && ay >= az) return [p.x, p.z];
  if (ax >= az) return [p.z, p.y];
  return [p.x, p.y];
}

/** Non-indexed, flat-shaded geometry with metre-scale UVs for one brush. */
export function brushGeometry(brush: LevelBrush): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  for (const face of brushFaces(brush)) {
    const first = face.verts[0];
    const firstUv = face.uvVerts[0];
    if (!first || !firstUv) continue;
    for (let i = 1; i + 1 < face.verts.length; i++) {
      const tri = [0, i, i + 1];
      for (const t of tri) {
        const p = face.verts[t] ?? first;
        const up = face.uvVerts[t] ?? firstUv;
        positions.push(p.x, p.y, p.z);
        normals.push(face.normal.x, face.normal.y, face.normal.z);
        uvs.push(...projectUv(up, face.uvNormal));
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return geometry;
}
