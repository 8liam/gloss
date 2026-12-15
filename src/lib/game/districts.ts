import { AREA_NAMES } from './areas.config';
import { AREA_IDS, type AreaId, type SaveData } from '../contracts';
import { getStoryData } from '../story';
import { AREA_FLAG, DISTRICT_BLURBS, DISTRICT_ORDER, DISTRICT_TEXT } from './districts.config';

/** One area as a Districts menu shows it. */
export interface District {
  readonly id: AreaId;
  readonly name: string;
  readonly blurb: string;
  /** Open in the story save. Free roam ignores this. */
  readonly unlocked: boolean;
  readonly restoredPercent: number;
  /** Fastest saved route time in the area, seconds. Null when no route was finished. */
  readonly bestSeconds: number | null;
  /** Title of the quest whose reward opens the area. Null for the hub. */
  readonly unlockQuestTitle: string | null;
}

/** `--area <id>` from argv: absent, a valid area, or an error message that lists the valid ids. */
export type AreaArg = { readonly kind: 'none' } | { readonly kind: 'area'; readonly area: AreaId } | { readonly kind: 'error'; readonly message: string };

const isAreaId = (value: string): value is AreaId => (AREA_IDS as readonly string[]).includes(value);

export function districtName(area: AreaId): string {
  return AREA_NAMES[area];
}

/** The quest whose reward unlocks `area`, from story data. Null when no quest does (the hub). */
export function unlockQuestTitle(area: AreaId): string | null {
  return getStoryData().quests.find((quest) => quest.rewards.unlockAreas.includes(area))?.title ?? null;
}

/** What Pip says when the player walks into the locked exit to `area`. */
export function lockedExitHint(area: AreaId): string {
  const quest = unlockQuestTitle(area);
  const template = quest === null ? DISTRICT_TEXT.lockedNoQuest : DISTRICT_TEXT.lockedByQuest;
  return template.replace('{area}', districtName(area)).replace('{quest}', quest ?? '');
}

/**
 * The save free roam plays: a copy of the stored save with every area
 * unlocked. Callers give it no save sink and an in-memory ghost store, so the
 * story save and stored ghosts are never written.
 */
export function freeRoamSave(stored: SaveData): SaveData {
  const save = structuredClone(stored);
  for (const id of AREA_IDS) {
    const progress = save.areas[id];
    if (progress) progress.unlocked = true;
    else save.areas[id] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
  }
  return save;
}

/** Every area in story order, with progress read from `save`. */
export function listDistricts(save: SaveData): District[] {
  return DISTRICT_ORDER.map((id) => {
    const progress = save.areas[id];
    const times = Object.values(progress?.bestTimes ?? {});
    return {
      id,
      name: districtName(id),
      blurb: DISTRICT_BLURBS[id],
      unlocked: progress?.unlocked === true,
      restoredPercent: progress?.restoredPercent ?? 0,
      bestSeconds: times.length > 0 ? Math.min(...times) : null,
      unlockQuestTitle: unlockQuestTitle(id),
    };
  });
}

/** The value given to `--area`, as `--area <id>` or `--area=<id>`. Null when the flag is absent; undefined when it has no value. */
function areaFlagValue(args: readonly string[]): string | null | undefined {
  const prefix = `${AREA_FLAG}=`;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === AREA_FLAG) {
      const next = args[i + 1];
      return next === undefined || next.startsWith('-') ? undefined : next;
    }
    if (arg?.startsWith(prefix)) return arg.length > prefix.length ? arg.slice(prefix.length) : undefined;
  }
  return null;
}

/** Read `--area <id>` or `--area=<id>` from command line arguments. */
export function parseAreaArg(args: readonly string[]): AreaArg {
  const value = areaFlagValue(args);
  if (value === null) return { kind: 'none' };
  const valid = DISTRICT_TEXT.validAreas.replace('{ids}', DISTRICT_ORDER.join(', '));
  if (value === undefined) return { kind: 'error', message: `${DISTRICT_TEXT.missingArea} ${valid}` };
  if (!isAreaId(value)) return { kind: 'error', message: `${DISTRICT_TEXT.unknownArea.replace('{id}', value)} ${valid}` };
  return { kind: 'area', area: value };
}
