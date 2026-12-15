/** Plain-tuple vector helpers. Pure, allocation-light, Y-up. */
export type Tuple3 = readonly [number, number, number];

export function distance3(a: Tuple3, b: Tuple3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function distanceXZ(a: Tuple3, b: Tuple3): number {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}

export function lerp3(a: Tuple3, b: Tuple3, t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Moves `from` toward `to` by at most `step` units. Returns the new point. */
export function moveToward(from: Tuple3, to: Tuple3, step: number): [number, number, number] {
  const d = distance3(from, to);
  if (d <= step || d === 0) return [to[0], to[1], to[2]];
  return lerp3(from, to, step / d);
}

/** True when the box [min, max] overlaps the box [bMin, bMax]. */
export function boxesOverlap(min: Tuple3, max: Tuple3, bMin: Tuple3, bMax: Tuple3): boolean {
  return (
    min[0] <= bMax[0] && max[0] >= bMin[0] && min[1] <= bMax[1] && max[1] >= bMin[1] && min[2] <= bMax[2] && max[2] >= bMin[2]
  );
}
