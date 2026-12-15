import type { CameraPose, ViewBasis } from './render.types';

const DEG = Math.PI / 180;

/**
 * Library view angles to a camera basis. Matches three's rotation
 * (pitch, yaw, 0) in YXZ order with the camera looking down -Z: yaw 0 faces
 * -Z, positive yaw turns toward -X, positive pitch looks up.
 * `fov` is horizontal, like the browser's settings.
 */
export function viewBasis(pose: CameraPose, width: number, height: number): ViewBasis {
  const yaw = pose.yaw * DEG;
  const pitch = pose.pitch * DEG;
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);
  const sp = Math.sin(pitch);
  const cp = Math.cos(pitch);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const focal = halfWidth / Math.tan((pose.fov * DEG) / 2);
  const kx = halfWidth / focal;
  const ky = halfHeight / focal;
  return {
    ex: pose.x,
    ey: pose.y,
    ez: pose.z,
    rx: cy,
    ry: 0,
    rz: -sy,
    ux: sp * sy,
    uy: cp,
    uz: sp * cy,
    fx: -sy * cp,
    fy: sp,
    fz: -cy * cp,
    focal,
    halfWidth,
    halfHeight,
    sideX: kx,
    sideY: ky,
    sideNormX: Math.sqrt(1 + kx * kx),
    sideNormY: Math.sqrt(1 + ky * ky),
  };
}

/** A world point in camera space: [right, up, forward depth]. */
export function toView(b: ViewBasis, x: number, y: number, z: number): [number, number, number] {
  const dx = x - b.ex;
  const dy = y - b.ey;
  const dz = z - b.ez;
  return [dx * b.rx + dy * b.ry + dz * b.rz, dx * b.ux + dy * b.uy + dz * b.uz, dx * b.fx + dy * b.fy + dz * b.fz];
}

/** `toView` into `out[0..2]`, for per-frame loops that must not allocate. */
export function toViewInto(b: ViewBasis, x: number, y: number, z: number, out: Float64Array): void {
  const dx = x - b.ex;
  const dy = y - b.ey;
  const dz = z - b.ez;
  out[0] = dx * b.rx + dy * b.ry + dz * b.rz;
  out[1] = dx * b.ux + dy * b.uy + dz * b.uz;
  out[2] = dx * b.fx + dy * b.fy + dz * b.fz;
}

/** Screen pixel of a camera-space point with positive depth. */
export function project(b: ViewBasis, right: number, up: number, depth: number): [number, number] {
  return [b.halfWidth + (right / depth) * b.focal, b.halfHeight - (up / depth) * b.focal];
}

/** True when a sphere is at least partly inside the view frustum (sides, near, far). */
export function sphereVisible(b: ViewBasis, x: number, y: number, z: number, radius: number, near: number, far: number): boolean {
  const dx = x - b.ex;
  const dy = y - b.ey;
  const dz = z - b.ez;
  const vz = dx * b.fx + dy * b.fy + dz * b.fz;
  if (vz + radius < near || vz - radius > far) return false;
  const vx = dx * b.rx + dy * b.ry + dz * b.rz;
  const vy = dx * b.ux + dy * b.uy + dz * b.uz;
  // Side planes through the eye: |v| / depth <= half / focal, padded by the radius.
  const kx = b.sideX;
  const ky = b.sideY;
  const nx = b.sideNormX;
  const ny = b.sideNormY;
  if (vx - kx * vz > radius * nx || -vx - kx * vz > radius * nx) return false;
  if (vy - ky * vz > radius * ny || -vy - ky * vz > radius * ny) return false;
  return true;
}
