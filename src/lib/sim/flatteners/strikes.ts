import { FLATTENER as F } from './flatteners.config';

export type StrikeResult = { strike: 1 | 2 } | null;

/** Two-strike rule: touch once and the screen flattens, touch again in time and you go back. */
export class Strikes {
  count: 0 | 1 = 0;
  private sinceStrike = Infinity;
  private sentBackLeft = 0;

  /** What the HUD shows: 2 for a moment after being sent back, else the live count. */
  get display(): 0 | 1 | 2 {
    return this.sentBackLeft > 0 ? 2 : this.count;
  }

  tick(dt: number): void {
    this.sinceStrike += dt;
    this.sentBackLeft = Math.max(0, this.sentBackLeft - dt);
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
    this.sentBackLeft = 0;
  }

  /** Call after the strike-2 respawn (which resets) so the HUD shows 2 briefly. */
  showSentBack(): void {
    this.sentBackLeft = F.sentBackDisplay;
  }
}
