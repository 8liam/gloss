import { MAX_TICKS_PER_FRAME, PHYSICS_DT } from '../../contracts';

/**
 * Fixed-timestep accumulator. Feed it real frame time; it calls `step` a
 * whole number of times and returns the render interpolation alpha (0..1).
 * Past MAX_TICKS_PER_FRAME it drops the backlog instead of spiralling.
 */
export class FixedStepLoop {
  private accumulator = 0;

  constructor(
    private readonly dt: number = PHYSICS_DT,
    private readonly maxTicks: number = MAX_TICKS_PER_FRAME,
  ) {}

  advance(frameSeconds: number, step: () => void): number {
    this.accumulator += Math.max(0, frameSeconds);
    let ticks = 0;
    while (this.accumulator >= this.dt && ticks < this.maxTicks) {
      step();
      this.accumulator -= this.dt;
      ticks++;
    }
    if (this.accumulator >= this.dt) this.accumulator %= this.dt;
    return this.accumulator / this.dt;
  }

  reset(): void {
    this.accumulator = 0;
  }
}
