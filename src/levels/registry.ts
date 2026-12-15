import {
  AREA_IDS,
  LevelSchema,
  WalkthroughSchema,
  type AreaId,
  type Level,
  type LevelInput,
  type Walkthrough,
  type WalkthroughInput,
} from '../lib/contracts';

/**
 * Level registry. Each area lives in src/levels/<area-id>/ with
 * `<area-id>.level.ts` (exports `level: LevelInput`) and
 * `<area-id>.walkthrough.ts` (exports `walkthrough: WalkthroughInput`).
 * Modules are discovered by file name, so area builders never edit a shared
 * file. Eager globs bundle every area into one chunk; switch to lazy globs if
 * level data grows past a few hundred kB.
 */
const levelModules = import.meta.glob<{ level?: LevelInput }>('./*/*.level.ts', { eager: true });
const walkthroughModules = import.meta.glob<{ walkthrough?: WalkthroughInput }>('./*/*.walkthrough.ts', { eager: true });

function isAreaId(value: string): value is AreaId {
  return (AREA_IDS as readonly string[]).includes(value);
}

/** Only `./<area-id>/<area-id>.<suffix>.ts` counts, so dev levels (e.g. dev-sandbox) never shadow an area. */
function collect<T>(modules: Record<string, T>, suffix: string, pick: (m: T) => { id: string } | undefined): Map<AreaId, T> {
  const out = new Map<AreaId, T>();
  for (const [path, module] of Object.entries(modules)) {
    const folder = path.split('/')[1] ?? '';
    const data = pick(module);
    if (!isAreaId(folder)) continue;
    if (!data || data.id !== folder || path !== `./${folder}/${folder}.${suffix}.ts`) {
      console.warn(`[levels] ignoring ${path}: expected ./${folder}/${folder}.${suffix}.ts with id "${folder}"`);
      continue;
    }
    out.set(folder, module);
  }
  return out;
}

const levelInputs = collect(levelModules, 'level', (m) => m.level);
const walkthroughInputs = collect(walkthroughModules, 'walkthrough', (m) =>
  m.walkthrough ? { id: m.walkthrough.area } : undefined,
);

const parsedLevels = new Map<AreaId, Level>();

/** Area ids that have a level module. */
export function availableAreas(): AreaId[] {
  return AREA_IDS.filter((id) => levelInputs.has(id));
}

/** Parse and cache an area's level. Throws with zod issues when the data is invalid. */
export function getLevel(area: AreaId): Level {
  const cached = parsedLevels.get(area);
  if (cached) return cached;
  const input = levelInputs.get(area)?.level;
  if (!input) throw new Error(`No level module for area "${area}"`);
  const level = LevelSchema.parse(input);
  parsedLevels.set(area, level);
  return level;
}

/** Parse an area's walkthrough, or undefined when the area has none yet. */
export function getWalkthrough(area: AreaId): Walkthrough | undefined {
  const input = walkthroughInputs.get(area)?.walkthrough;
  return input ? WalkthroughSchema.parse(input) : undefined;
}
