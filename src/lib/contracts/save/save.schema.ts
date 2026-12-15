import { z } from 'zod';
import { AREA_IDS, ENDING_IDS } from '../ids/ids.config';
import { QUEST_STATUSES, SAVE_FORMAT_VERSION } from './save.config';

const AreaProgressSchema = z.object({
  unlocked: z.boolean().default(false),
  /** 0..100. The Fork ending needs every area at 100. */
  restoredPercent: z.number().min(0).max(100).default(0),
  /** Best times by route id, seconds. */
  bestTimes: z.record(z.string(), z.number().positive()).default({}),
});

export const SaveSchema = z.object({
  formatVersion: z.literal(SAVE_FORMAT_VERSION),
  /** Boot sequence can be skipped once this is true. */
  bootSeen: z.boolean().default(false),
  playtimeSeconds: z.number().nonnegative().default(0),
  currentArea: z.enum(AREA_IDS).default('lagoon-key'),
  lastCheckpointId: z.string().nullable().default(null),
  /** Story chapter index, 0 = tutorial. */
  chapter: z.number().int().nonnegative().default(0),
  areas: z.partialRecord(z.enum(AREA_IDS), AreaProgressSchema).default({}),
  quests: z.record(z.string(), z.enum(QUEST_STATUSES)).default({}),
  fish: z.array(z.string()).default([]),
  gadgets: z.array(z.string()).default([]),
  wallpapers: z.array(z.string()).default([]),
  /** Story choices by choice id. */
  choices: z.record(z.string(), z.string()).default({}),
  /** Free story flags. */
  flags: z.record(z.string(), z.boolean()).default({}),
  ending: z.enum(ENDING_IDS).nullable().default(null),
  endingsSeen: z.array(z.enum(ENDING_IDS)).default([]),
  /** Ghost replays by route id, base64 of the compact input log. */
  ghosts: z.record(z.string(), z.string()).default({}),
});

export type SaveData = z.output<typeof SaveSchema>;

export function createEmptySave(): SaveData {
  return SaveSchema.parse({ formatVersion: SAVE_FORMAT_VERSION });
}
