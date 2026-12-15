import { z } from 'zod';
import { AREA_IDS, CHARACTER_IDS, ENDING_IDS, SKILL_IDS } from '../ids/ids.config';
import { QUEST_KINDS } from './story.config';

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'kebab-case id');

export const ObjectiveSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('reach'), area: z.enum(AREA_IDS), triggerId: id }),
  z.object({ kind: z.literal('talk'), characterId: z.enum(CHARACTER_IDS), dialogueId: id }),
  z.object({ kind: z.literal('deliver'), area: z.enum(AREA_IDS), deliveryId: id, parSeconds: z.number().positive() }),
  z.object({ kind: z.literal('collect'), itemKind: z.enum(['fish', 'gadget', 'wallpaper']), itemId: id }),
  z.object({ kind: z.literal('restore'), area: z.enum(AREA_IDS), percent: z.number().min(0).max(100) }),
  z.object({ kind: z.literal('finish-route'), area: z.enum(AREA_IDS), routeId: id, parSeconds: z.number().positive() }),
  z.object({ kind: z.literal('beat-ghost'), area: z.enum(AREA_IDS), routeId: id }),
  z.object({ kind: z.literal('choose'), choiceId: id }),
]);

export const QuestSchema = z.object({
  id,
  kind: z.enum(QUEST_KINDS),
  area: z.enum(AREA_IDS),
  title: z.string().min(1),
  summary: z.string().min(1),
  /** The movement skill this task teaches or tests. */
  skill: z.enum(SKILL_IDS),
  giver: z.enum(CHARACTER_IDS),
  prerequisites: z.array(id).default([]),
  /** Chapter in which it unlocks. */
  chapter: z.number().int().nonnegative(),
  objectives: z.array(ObjectiveSchema).min(1),
  rewards: z
    .object({
      fish: z.array(id).default([]),
      gadgets: z.array(id).default([]),
      wallpapers: z.array(id).default([]),
      flags: z.array(z.string()).default([]),
      unlockAreas: z.array(z.enum(AREA_IDS)).default([]),
    })
    .default({ fish: [], gadgets: [], wallpapers: [], flags: [], unlockAreas: [] }),
});

export const DialogueLineSchema = z.object({
  speaker: z.enum(CHARACTER_IDS),
  text: z.string().min(1),
});

export const DialogueSchema = z.object({
  id,
  lines: z.array(DialogueLineSchema).min(1),
  /** Optional choice at the end. */
  choice: z
    .object({
      choiceId: id,
      prompt: z.string(),
      options: z.array(z.object({ value: id, label: z.string() })).min(1),
    })
    .optional(),
});

/** Ambient citizen chatter. 'glossy' lines are warm and specific; 'flat' lines read as toast notifications. */
export const AmbientSetSchema = z.object({
  id,
  glossy: z.array(z.string()).min(1),
  flat: z.array(z.string()).min(1),
});

export const EndingRuleSchema = z.object({
  ending: z.enum(ENDING_IDS),
  /** Every flag listed must be true. */
  requiresFlags: z.array(z.string()).default([]),
  /** Each area must be at least this restored. */
  requiresAllAreasRestored: z.number().min(0).max(100).default(0),
  requiresAllFish: z.boolean().default(false),
  choiceId: id,
  choiceValue: id,
});

export type Objective = z.output<typeof ObjectiveSchema>;
export type Quest = z.output<typeof QuestSchema>;
export type Dialogue = z.output<typeof DialogueSchema>;
export type DialogueLine = z.output<typeof DialogueLineSchema>;
export type AmbientSet = z.output<typeof AmbientSetSchema>;
export type EndingRule = z.output<typeof EndingRuleSchema>;
