import { z } from 'zod';
import { AREA_IDS, CHARACTER_IDS, ENDING_IDS, IdSchema } from '../contracts';
import { PIP_SITUATIONS } from './story.config';

/** A fish, gadget or wallpaper. */
export const CollectibleEntrySchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  description: z.string().min(1),
});

export const PipLinesSchema = z.record(z.enum(PIP_SITUATIONS), z.array(z.string().min(1)).min(1));

export const BootStringsSchema = z.object({
  /** Shown one after another while the title desktop loads. */
  loading: z.array(z.string().min(1)).min(1),
  /** The consent prompt shown once before the title desktop. Both buttons agree. */
  consent: z.object({
    title: z.string().min(1),
    body: z.string().min(1),
    buttons: z.tuple([z.string().min(1), z.string().min(1)]),
  }),
  /** Pause-menu button labels. */
  pauseMenu: z.array(z.string().min(1)).min(1),
});

/** An NPC a level must place. */
export const NpcPlacementSchema = z.object({
  area: z.enum(AREA_IDS),
  entityId: IdSchema,
  characterId: z.enum(CHARACTER_IDS),
  dialogueId: IdSchema.optional(),
  ambientId: IdSchema.optional(),
  /**
   * Side quest this NPC hands out. While `availableQuests()` includes it, the
   * sim emits `interact` with event `quest:<id>` instead of `talk:<dialogueId>`.
   */
  offersQuestId: IdSchema.optional(),
});

/** An 'event' trigger that starts a dialogue (radio calls, Pip asides). */
export const DialogueTriggerSchema = z.object({
  area: z.enum(AREA_IDS),
  triggerId: IdSchema,
  dialogueId: IdSchema,
});

export const EndingPresentationSchema = z.object({
  ending: z.enum(ENDING_IDS),
  title: z.string().min(1),
  summary: z.string().min(1),
  creditsStyle: z.string().min(1),
});

export type CollectibleEntry = z.output<typeof CollectibleEntrySchema>;
export type CollectibleEntryInput = z.input<typeof CollectibleEntrySchema>;
export type PipLines = z.output<typeof PipLinesSchema>;
export type PipLinesInput = z.input<typeof PipLinesSchema>;
export type BootStrings = z.output<typeof BootStringsSchema>;
export type BootStringsInput = z.input<typeof BootStringsSchema>;
export type NpcPlacement = z.output<typeof NpcPlacementSchema>;
export type NpcPlacementInput = z.input<typeof NpcPlacementSchema>;
export type DialogueTrigger = z.output<typeof DialogueTriggerSchema>;
export type DialogueTriggerInput = z.input<typeof DialogueTriggerSchema>;
export type EndingPresentation = z.output<typeof EndingPresentationSchema>;
export type EndingPresentationInput = z.input<typeof EndingPresentationSchema>;
export type PipSituation = (typeof PIP_SITUATIONS)[number];
