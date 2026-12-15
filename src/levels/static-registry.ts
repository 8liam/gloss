import { LevelSchema, type AreaId, type Level, type LevelInput } from '../lib/contracts';
import type { LevelSource } from '../lib/game';
import { level as aquariumPlaza } from './aquarium-plaza/aquarium-plaza.level';
import { level as greenhouseArcology } from './greenhouse-arcology/greenhouse-arcology.level';
import { level as lagoonKey } from './lagoon-key/lagoon-key.level';
import { level as mediaDistrict } from './media-district/media-district.level';
import { level as skyrailHeights } from './skyrail-heights/skyrail-heights.level';
import { level as theCloud } from './the-cloud/the-cloud.level';

/**
 * Level registry without `import.meta.glob`, for Node (the terminal front end,
 * tsx, esbuild). The browser keeps registry.ts. The full Record makes a
 * missing area a type error; a unit test checks both list the same areas.
 */
const LEVEL_INPUTS: Record<AreaId, LevelInput> = {
  'lagoon-key': lagoonKey,
  'aquarium-plaza': aquariumPlaza,
  'skyrail-heights': skyrailHeights,
  'greenhouse-arcology': greenhouseArcology,
  'media-district': mediaDistrict,
  'the-cloud': theCloud,
};

const parsed = new Map<AreaId, Level>();

/** Area ids that have a level module. */
export function staticAreas(): AreaId[] {
  return (Object.keys(LEVEL_INPUTS) as AreaId[]).filter((area) => LEVEL_INPUTS[area] !== undefined);
}

/** Parsed levels by area, cached. Throws with zod issues when the data is invalid. */
export const staticLevels: LevelSource = {
  has: (area) => LEVEL_INPUTS[area] !== undefined,
  get: (area) => {
    const cached = parsed.get(area);
    if (cached) return cached;
    const input = LEVEL_INPUTS[area];
    if (!input) throw new Error(`No level module for area "${area}"`);
    const level = LevelSchema.parse(input);
    parsed.set(area, level);
    return level;
  },
};
