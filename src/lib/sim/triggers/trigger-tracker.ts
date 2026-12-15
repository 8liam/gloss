import type { LevelTrigger } from '../../contracts';
import { boxesOverlap, type Tuple3 } from '../../../utils/math/tuple';

/** Hull-vs-AABB enter detection. Returns triggers the hull entered this tick. */
export class TriggerTracker {
  private inside = new Set<string>();

  constructor(private readonly triggers: readonly LevelTrigger[]) {}

  update(hullMin: Tuple3, hullMax: Tuple3): LevelTrigger[] {
    const now = this.overlaps(hullMin, hullMax);
    const entered = this.triggers.filter((t) => now.has(t.id) && !this.inside.has(t.id));
    this.inside = now;
    return entered;
  }

  /** Take the hull's current overlaps as already entered, e.g. after a respawn teleport, so they don't fire. */
  seed(hullMin: Tuple3, hullMax: Tuple3): void {
    this.inside = this.overlaps(hullMin, hullMax);
  }

  private overlaps(hullMin: Tuple3, hullMax: Tuple3): Set<string> {
    const ids = new Set<string>();
    for (const t of this.triggers) if (boxesOverlap(hullMin, hullMax, t.min, t.max)) ids.add(t.id);
    return ids;
  }
}
