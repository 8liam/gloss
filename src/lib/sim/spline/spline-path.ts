import type { Vec3Tuple } from '../../contracts';
import { distance3, lerp3, type Tuple3 } from '../../../utils/math/tuple';

export interface PathProjection {
  /** Arc length of the closest point. */
  readonly s: number;
  readonly segment: number;
  readonly distance: number;
}

/**
 * Polyline through spline points with arc-length lookup. Splines are
 * linear between authored points: authors add points where curves matter.
 */
export class SplinePath {
  readonly points: readonly Vec3Tuple[];
  /** Arc length at each point. Closed paths add the closing segment. */
  readonly arc: readonly number[];
  readonly length: number;

  constructor(points: readonly Vec3Tuple[], readonly closed = false) {
    const first = points[0];
    this.points = closed && first ? [...points, first] : points;
    const arc = [0];
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1];
      const b = this.points[i];
      arc.push((arc[i - 1] ?? 0) + (a && b ? distance3(a, b) : 0));
    }
    this.arc = arc;
    this.length = arc[arc.length - 1] ?? 0;
  }

  get segmentCount(): number {
    return this.points.length - 1;
  }

  /** Point at arc length s, clamped to the ends (wrapped when closed). */
  pointAt(s: number): [number, number, number] {
    let t = s;
    if (this.closed && this.length > 0) t = ((s % this.length) + this.length) % this.length;
    t = Math.max(0, Math.min(this.length, t));
    for (let i = 1; i < this.points.length; i++) {
      const end = this.arc[i] ?? 0;
      if (t <= end || i === this.points.length - 1) {
        const start = this.arc[i - 1] ?? 0;
        const a = this.points[i - 1];
        const b = this.points[i];
        if (!a || !b) break;
        const span = end - start;
        return lerp3(a, b, span > 0 ? (t - start) / span : 0);
      }
    }
    const only = this.points[0];
    return only ? [only[0], only[1], only[2]] : [0, 0, 0];
  }

  /** Closest point on segments [from, to] (inclusive, clamped). */
  project(p: Tuple3, from = 0, to = this.segmentCount - 1): PathProjection {
    let best: PathProjection = { s: 0, segment: 0, distance: Infinity };
    const lo = Math.max(0, from);
    const hi = Math.min(this.segmentCount - 1, to);
    for (let i = lo; i <= hi; i++) {
      const a = this.points[i];
      const b = this.points[i + 1];
      if (!a || !b) continue;
      const ab: Tuple3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const lenSq = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
      const raw = lenSq > 0 ? ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / lenSq : 0;
      const t = Math.max(0, Math.min(1, raw));
      const q = lerp3(a, b, t);
      const d = distance3(p, q);
      if (d < best.distance) best = { s: (this.arc[i] ?? 0) + t * Math.sqrt(lenSq), segment: i, distance: d };
    }
    return best;
  }
}
