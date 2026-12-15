import { toRadians } from './angles';
import type { Tuple3 } from './tuple';

export interface Basis {
  readonly x: Tuple3;
  readonly y: Tuple3;
  readonly z: Tuple3;
}

/**
 * Orthonormal basis (rotated local axes in world space) for Euler degrees
 * [x, y, z] applied in YXZ order: R = Ry * Rx * Rz. Matches three.js
 * `new Euler(x, y, z, 'YXZ')`, so render and collision agree.
 */
export function basisFromEulerYXZ(rotationDegrees: Tuple3): Basis {
  const rx = toRadians(rotationDegrees[0]);
  const ry = toRadians(rotationDegrees[1]);
  const rz = toRadians(rotationDegrees[2]);
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  // Columns of Ry * Rx * Rz.
  return {
    x: [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz],
    y: [-cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz],
    z: [sy * cx, -sx, cy * cx],
  };
}
