import type { AreaId } from '../contracts';
import { DISTRICT_ORDER, type LevelSource } from '../game';
import { availableAreas, getLevel } from '../../levels/registry';

/** The six areas from the level registry, parsed on first use. */
export const registryLevelSource: LevelSource = {
  has: (area: AreaId) => availableAreas().includes(area),
  get: (area: AreaId) => getLevel(area),
};

/** Areas the Districts window offers: the shared story order, limited to areas with a level. */
export function districtAreas(): readonly AreaId[] {
  return DISTRICT_ORDER.filter((area) => registryLevelSource.has(area));
}
