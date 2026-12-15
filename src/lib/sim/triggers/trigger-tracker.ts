import type { LevelTrigger } from '../../contracts';
import { boxesOverlap, type Tuple3 } from '../../../utils/math/tuple';

/** Hull-vs-AABB enter detection. Returns triggers the hull entered this tick. */
export class TriggerTracker {
  private inside = new Set<string>();

  constructor(private readonly triggers: readonly LevelTrigger[]) {}

  update(hullMin: Tuple3, hullMax: Tuple3): LevelTrigger[] {
    const now = new Set<string>();
    const entered: LevelTrigger[] = [];
    for (const t of this.triggers) {
      if (!boxesOverlap(hullMin, hullMax, t.min, t.max)) continue;
      now.add(t.id);
      if (!this.inside.has(t.id)) entered.push(t);
    }
    this.inside = now;
    return entered;
  }

  /** Forget overlaps, e.g. after a respawn teleport. */
  reset(): void {
    this.inside.clear();
  }
}
