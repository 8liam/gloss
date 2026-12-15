import type { AreaId } from '../contracts';
import type { LevelSource } from '../game';
import { availableAreas, getLevel } from '../../levels/registry';

/** The six areas from the level registry, parsed on first use. */
export const registryLevelSource: LevelSource = {
  has: (area: AreaId) => availableAreas().includes(area),
  get: (area: AreaId) => getLevel(area),
};

/** Areas the Districts window offers, in story order. */
export function districtAreas(): readonly AreaId[] {
  return availableAreas();
}
