import { dot, vec3, type Vec3, type World } from '@unsurf/cs-movement';
import type { EntityOf, FlattenerSnapshot, Vec3Tuple } from '../../contracts';
import { distance3, moveToward, type Tuple3 } from '../../../utils/math/tuple';
import { SplinePath } from '../spline/spline-path';
import { FLATTENER as F } from './flatteners.config';

export type FlattenerChange = 'hunting' | 'lost' | null;

const toVec = (t: Tuple3): Vec3 => vec3(t[0], t[1], t[2]);
const toTuple = (v: Vec3): [number, number, number] => [v.x, v.y, v.z];

/**
 * One Flattener. Patrols its spline (loops when closed, ping-pongs when open),
 * hunts the player it can see inside aggroRadius, and returns to the patrol
 * line when it loses them. While hunting or returning it collides with the
 * world and slides along walls; the authored patrol line itself is trusted.
 */
export class Flattener {
  readonly id: string;
  position: [number, number, number];
  prevPosition: [number, number, number];
  hunting = false;
  /** Whether the last update had a clear line to the target. Touches need it too. */
  seesTarget = false;
  private s = 0;
  private direction: 1 | -1 = 1;
  private returning = false;
  private unseenFor = 0;
  private readonly mins = vec3(-F.hullHalfExtent, -F.hullHalfExtent, -F.hullHalfExtent);
  private readonly maxs = vec3(F.hullHalfExtent, F.hullHalfExtent, F.hullHalfExtent);

  constructor(
    private readonly entity: EntityOf<'flattener'>,
    private readonly path: SplinePath,
    private readonly world: World,
  ) {
    this.id = entity.id;
    this.position = [...entity.position];
    this.prevPosition = [...entity.position];
    this.s = path.project(entity.position).s;
  }

  reset(): void {
    this.position = [...this.entity.position];
    this.prevPosition = [...this.entity.position];
    this.s = this.path.project(this.entity.position).s;
    this.hunting = false;
    this.seesTarget = false;
    this.returning = false;
    this.unseenFor = 0;
    this.direction = 1;
  }

  update(target: Tuple3, dt: number): FlattenerChange {
    this.prevPosition = this.position;
    const distance = distance3(this.position, target);
    this.seesTarget = this.canSee(target);
    this.unseenFor = this.seesTarget ? 0 : this.unseenFor + dt;
    let change: FlattenerChange = null;
    if (!this.hunting && this.seesTarget && distance <= this.entity.aggroRadius) {
      this.hunting = true;
      change = 'hunting';
    } else if (this.hunting && (distance > this.entity.aggroRadius * F.loseRadiusFactor || this.unseenFor >= F.loseSightTime)) {
      this.hunting = false;
      this.returning = true;
      this.s = this.path.project(this.position).s;
      change = 'lost';
    }

    if (this.hunting) {
      this.position = this.moveClipped(target, this.entity.speed * dt);
    } else {
      this.patrol(dt);
    }
    return change;
  }

  private canSee(target: Tuple3): boolean {
    const tr = this.world.trace(toVec(this.position), toVec(target), this.mins, this.maxs);
    return !tr.startSolid && tr.fraction >= 1;
  }

  /** Moves toward `to` by up to `step`, sliding once along whatever it hits. */
  private moveClipped(to: Tuple3, step: number): [number, number, number] {
    const start = toVec(this.position);
    const end = toVec(moveToward(this.position, to, step));
    const tr = this.world.trace(start, end, this.mins, this.maxs);
    // Already inside a brush (the patrol line may cross one): move freely so it can get out.
    if (tr.startSolid || tr.fraction >= 1 || !tr.normal) return toTuple(end);
    const n = tr.normal;
    const rest = vec3(end.x - tr.endPos.x, end.y - tr.endPos.y, end.z - tr.endPos.z);
    const into = dot(rest, n);
    const slideEnd = vec3(tr.endPos.x + rest.x - n.x * into, tr.endPos.y + rest.y - n.y * into, tr.endPos.z + rest.z - n.z * into);
    return toTuple(this.world.trace(tr.endPos, slideEnd, this.mins, this.maxs).endPos);
  }

  private patrol(dt: number): void {
    const step = this.entity.speed * F.patrolSpeedFactor * dt;
    if (this.returning) {
      const home = this.path.pointAt(this.s);
      const next = this.moveClipped(home, step);
      const stuck = distance3(next, this.position) < F.stuckDistance;
      this.position = stuck ? home : next;
      if (stuck || distance3(this.position, home) < step) this.returning = false;
      return;
    }
    this.s += step * this.direction;
    if (!this.path.closed) {
      if (this.s >= this.path.length) this.direction = -1;
      if (this.s <= 0) this.direction = 1;
    }
    this.position = this.path.pointAt(this.s);
  }

  snapshot(): FlattenerSnapshot {
    return { id: this.id, prevPosition: this.prevPosition, position: this.position, hunting: this.hunting };
  }
}

export function createFlattener(
  entity: EntityOf<'flattener'>,
  splines: ReadonlyMap<string, { points: Vec3Tuple[]; closed: boolean }>,
  world: World,
): Flattener {
  const spline = splines.get(entity.splineId);
  if (!spline) throw new Error(`flattener "${entity.id}" has unknown spline "${entity.splineId}"`);
  return new Flattener(entity, new SplinePath(spline.points, spline.closed), world);
}
