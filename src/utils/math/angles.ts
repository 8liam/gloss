const DEG = Math.PI / 180;

export function toRadians(degrees: number): number {
  return degrees * DEG;
}

export function toDegrees(radians: number): number {
  return radians / DEG;
}

/** Wraps an angle in degrees to (-180, 180]. */
export function wrapDegrees(degrees: number): number {
  const wrapped = ((((degrees + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 ? 180 : wrapped;
}

/**
 * Library yaw (degrees) that faces the XZ direction (dx, dz).
 * @unsurf/cs-movement: forward = (-sin yaw, 0, -cos yaw), so yaw 0 faces -Z
 * and increasing yaw turns left.
 */
export function yawFacing(dx: number, dz: number): number {
  return toDegrees(Math.atan2(-dx, -dz));
}
