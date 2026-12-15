import { AREA_IDS, LevelSchema, type AreaId, type Level, type LevelInput } from '../lib/contracts';

/**
 * Level registry. Area modules are discovered by file name, so area builders
 * never edit a shared file. Works under Vite and Vitest (import.meta.glob).
 * The glob pattern must be a literal; it matches LEVEL_MODULE_GLOB in levels.config.ts.
 */
const modules = import.meta.glob<{ level?: LevelInput }>('./*/*.level.ts', { eager: true });

/** Only `./<area-id>/<area-id>.level.ts` counts, so dev levels (e.g. dev-sandbox) never shadow an area. */
const inputs = new Map<AreaId, LevelInput>();
for (const [path, module] of Object.entries(modules)) {
  const folder = path.split('/')[1];
  const input = module.level;
  if (!input || folder !== input.id || path !== `./${folder}/${folder}.level.ts`) continue;
  if ((AREA_IDS as readonly string[]).includes(input.id)) inputs.set(input.id, input);
}

const parsed = new Map<AreaId, Level>();

/** Area ids that have a level module. */
export function availableAreas(): AreaId[] {
  return AREA_IDS.filter((id) => inputs.has(id));
}

/** Parse and cache an area's level. Throws with zod issues when the data is invalid. */
export function getLevel(area: AreaId): Level {
  const cached = parsed.get(area);
  if (cached) return cached;
  const input = inputs.get(area);
  if (!input) throw new Error(`No level module for area "${area}"`);
  const level = LevelSchema.parse(input);
  parsed.set(area, level);
  return level;
}

/** Raw authoring data, for tools that need the unparsed form. */
export function getLevelInput(area: AreaId): LevelInput | undefined {
  return inputs.get(area);
}
