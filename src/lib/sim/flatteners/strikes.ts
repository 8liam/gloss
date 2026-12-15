import { FLATTENER as F } from './flatteners.config';

export type StrikeResult = { strike: 1 | 2 } | null;

/** Two-strike rule: touch once and the screen flattens, touch again in time and you go back. */
export class Strikes {
  count: 0 | 1 = 0;
  private sinceStrike = Infinity;

  tick(dt: number): void {
    this.sinceStrike += dt;
    if (this.count === 1 && this.sinceStrike >= F.strikeDecay) this.count = 0;
  }

  touch(): StrikeResult {
    if (this.sinceStrike < F.touchCooldown) return null;
    this.sinceStrike = 0;
    if (this.count === 0) {
      this.count = 1;
      return { strike: 1 };
    }
    this.count = 0;
    return { strike: 2 };
  }

  reset(): void {
    this.count = 0;
    this.sinceStrike = Infinity;
  }
}
