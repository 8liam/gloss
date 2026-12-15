import type { EntityOf, FlattenerSnapshot, Vec3Tuple } from '../../contracts';
import { distance3, moveToward, type Tuple3 } from '../../../utils/math/tuple';
import { SplinePath } from '../spline/spline-path';
import { FLATTENER as F } from './flatteners.config';

export type FlattenerChange = 'hunting' | 'lost' | null;

/**
 * One Flattener. Patrols its spline (loops when closed, ping-pongs when open),
 * hunts the player inside aggroRadius, and returns to the patrol line when it
 * loses them. Flies straight; it does not collide with the world.
 */
export class Flattener {
  readonly id: string;
  position: [number, number, number];
  prevPosition: [number, number, number];
  hunting = false;
  private s = 0;
  private direction: 1 | -1 = 1;
  private returning = false;

  constructor(
    private readonly entity: EntityOf<'flattener'>,
    private readonly path: SplinePath,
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
    this.returning = false;
    this.direction = 1;
  }

  update(target: Tuple3, dt: number): FlattenerChange {
    this.prevPosition = this.position;
    const distance = distance3(this.position, target);
    let change: FlattenerChange = null;
    if (!this.hunting && distance <= this.entity.aggroRadius) {
      this.hunting = true;
      change = 'hunting';
    } else if (this.hunting && distance > this.entity.aggroRadius * F.loseRadiusFactor) {
      this.hunting = false;
      this.returning = true;
      this.s = this.path.project(this.position).s;
      change = 'lost';
    }

    if (this.hunting) {
      this.position = moveToward(this.position, target, this.entity.speed * dt);
    } else {
      this.patrol(dt);
    }
    return change;
  }

  private patrol(dt: number): void {
    const step = this.entity.speed * F.patrolSpeedFactor * dt;
    if (this.returning) {
      const home = this.path.pointAt(this.s);
      this.position = moveToward(this.position, home, step);
      if (distance3(this.position, home) < step) this.returning = false;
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

export function createFlattener(entity: EntityOf<'flattener'>, splines: ReadonlyMap<string, { points: Vec3Tuple[]; closed: boolean }>): Flattener {
  const spline = splines.get(entity.splineId);
  if (!spline) throw new Error(`flattener "${entity.id}" has unknown spline "${entity.splineId}"`);
  return new Flattener(entity, new SplinePath(spline.points, spline.closed));
}
