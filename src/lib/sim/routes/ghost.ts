import type { GhostSnapshot, Vec3Tuple } from '../../contracts';
import { GHOST_MAX_TICKS } from './routes.config';

/** A recorded route run: one frame per tick, flat [x, y, z, yaw, x, y, z, yaw, ...]. */
export interface Ghost {
  readonly routeId: string;
  readonly tickRate: number;
  readonly seconds: number;
  readonly frames: Float32Array;
}

export const GHOST_FRAME_STRIDE = 4;

export function ghostFrameCount(ghost: Ghost): number {
  return ghost.frames.length / GHOST_FRAME_STRIDE;
}

export class GhostRecorder {
  private readonly data: number[] = [];

  constructor(readonly routeId: string) {}

  record(position: Vec3Tuple, yaw: number): void {
    if (this.data.length / GHOST_FRAME_STRIDE >= GHOST_MAX_TICKS) return;
    this.data.push(position[0], position[1], position[2], yaw);
  }

  finish(seconds: number, tickRate: number): Ghost {
    return { routeId: this.routeId, tickRate, seconds, frames: Float32Array.from(this.data) };
  }
}

/** Plays a ghost back one tick at a time. Holds the last frame when done. */
export class GhostPlayer {
  /** -1 = waiting at the start; advance() shows frame 0 on the first timed tick. */
  private tick = -1;

  constructor(readonly ghost: Ghost) {}

  private frame(index: number): { position: Vec3Tuple; yaw: number } {
    const last = ghostFrameCount(this.ghost) - 1;
    const i = Math.max(0, Math.min(index, last)) * GHOST_FRAME_STRIDE;
    const f = this.ghost.frames;
    return { position: [f[i] ?? 0, f[i + 1] ?? 0, f[i + 2] ?? 0], yaw: f[i + 3] ?? 0 };
  }

  advance(): void {
    this.tick++;
  }

  restart(): void {
    this.tick = -1;
  }

  snapshot(): GhostSnapshot {
    const prev = this.frame(this.tick - 1);
    const curr = this.frame(this.tick);
    return { id: `ghost-${this.ghost.routeId}`, routeId: this.ghost.routeId, prevPosition: prev.position, position: curr.position, yaw: curr.yaw };
  }
}
