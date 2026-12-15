import { z } from 'zod';
import { AREA_IDS, ENDING_IDS, HUB_AREA_ID } from '../ids/ids.config';
import { QUEST_STATUSES, SAVE_FORMAT_VERSION } from './save.config';

/**
 * Save file. Recovery policy: every field has a default and falls back to
 * it when invalid (`.catch`), so a single corrupt value never wipes progress.
 * A different formatVersion goes through migrateSave before parsing.
 */

const AreaProgressSchema = z.object({
  unlocked: z.boolean().default(false),
  /** 0..100. The Fork ending needs every area at 100. */
  restoredPercent: z.number().min(0).max(100).default(0),
  /** Best times by route id, seconds. */
  bestTimes: z.record(z.string(), z.number().positive()).default({}),
  /** Best delivery times by delivery id, seconds. */
  bestDeliveries: z.record(z.string(), z.number().positive()).default({}),
});

export const SaveSchema = z.object({
  formatVersion: z.literal(SAVE_FORMAT_VERSION),
  /** Boot sequence can be skipped once this is true. */
  bootSeen: z.boolean().default(false).catch(false),
  playtimeSeconds: z.number().nonnegative().default(0).catch(0),
  currentArea: z.enum(AREA_IDS).default(HUB_AREA_ID).catch(HUB_AREA_ID),
  lastCheckpointId: z.string().nullable().default(null).catch(null),
  /** Story chapter index, 0 = tutorial. */
  chapter: z.number().int().nonnegative().default(0).catch(0),
  areas: z.partialRecord(z.enum(AREA_IDS), AreaProgressSchema).default({}).catch({}),
  quests: z.record(z.string(), z.enum(QUEST_STATUSES)).default({}).catch({}),
  fish: z.array(z.string()).default([]).catch([]),
  gadgets: z.array(z.string()).default([]).catch([]),
  wallpapers: z.array(z.string()).default([]).catch([]),
  /** Story choices by choice id. */
  choices: z.record(z.string(), z.string()).default({}).catch({}),
  /** Free story flags. */
  flags: z.record(z.string(), z.boolean()).default({}).catch({}),
  ending: z.enum(ENDING_IDS).nullable().default(null).catch(null),
  endingsSeen: z.array(z.enum(ENDING_IDS)).default([]).catch([]),
  /** Route ids that have a stored ghost in IndexedDB (GHOST_STORE_NAME). */
  ghostRoutes: z.array(z.string()).default([]).catch([]),
});

export type SaveData = z.output<typeof SaveSchema>;
export type SaveDataInput = z.input<typeof SaveSchema>;

export function createEmptySave(): SaveData {
  return SaveSchema.parse({ formatVersion: SAVE_FORMAT_VERSION });
}

/** Bring an older save up to SAVE_FORMAT_VERSION. Add a step per version bump. */
export function migrateSave(raw: unknown): unknown {
  return raw;
}

/** Parse an untrusted stored save. Returns null only when nothing is salvageable. */
export function parseSave(raw: unknown): SaveData | null {
  const result = SaveSchema.safeParse(migrateSave(raw));
  return result.success ? result.data : null;
}
