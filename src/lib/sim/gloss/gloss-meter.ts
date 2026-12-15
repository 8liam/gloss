import { clamp, lerp } from '../../../utils/math/scalar';
import { GLOSS_METER as G } from './gloss.config';

export interface GlossMeterInput {
  /** Horizontal speed, u/s. */
  readonly speed: number;
  readonly surfing: boolean;
  /** Chain length if the player hopped this tick, else 0. */
  readonly hopChain: number;
  readonly cleanLanding: boolean;
}

/** Rate of change per second from speed alone. Negative drains. */
export function speedRate(speed: number): number {
  if (speed < G.stopSpeed) return -G.stopDrainRate;
  if (speed < G.slowSpeed) return -lerp(G.slowDrainRate, G.cruiseDrainRate, (speed - G.stopSpeed) / (G.slowSpeed - G.stopSpeed));
  if (speed <= G.fillSpeed) return -G.cruiseDrainRate;
  return G.speedFillRate * clamp((speed - G.fillSpeed) / G.fillSpeedRange, 0, 1);
}

/** The 0..1 gloss meter. Emits a change only when it moved by eventStep. */
export class GlossMeter {
  value = 0;
  private lastEmitted = 0;

  update(input: GlossMeterInput, dt: number): void {
    let delta = speedRate(input.speed) * dt;
    if (input.surfing) delta += G.surfFillRate * dt;
    if (input.hopChain >= 2) delta += G.chainHopBonus * Math.min(input.hopChain, G.chainBonusCap);
    if (input.cleanLanding) delta += G.cleanLandingBonus;
    this.value = clamp(this.value + delta, 0, 1);
  }

  /** Returns the value to announce, or null when the change is below the step. */
  takeChange(): number | null {
    const atEdge = (this.value === 0 || this.value === 1) && this.value !== this.lastEmitted;
    if (!atEdge && Math.abs(this.value - this.lastEmitted) < G.eventStep) return null;
    this.lastEmitted = this.value;
    return this.value;
  }

  onRespawn(): void {
    this.value *= G.respawnKeep;
  }
}
