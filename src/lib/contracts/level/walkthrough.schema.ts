import { z } from 'zod';
import { AREA_IDS } from '../ids/ids.config';
import { IdSchema } from '../ids/ids.schema';
import { RouteHintSchema } from './level.schema';

/**
 * A scripted playthrough of one area, played by the autopilot through real
 * physics in headless tests. Each leg follows one of the level's splines,
 * then optionally does something at its end. Legs run in order; `optional`
 * legs are side content (fish, gadgets, wallpapers, side quests) that only
 * the 100% (Fork) playthrough runs.
 */
export const WalkthroughStepSchema = z.discriminatedUnion('kind', [
  /** Press interact near an entity (NPC or interact entity). */
  z.object({ kind: z.literal('interact'), entityId: IdSchema }),
  /** Answer the open dialogue choice. Use 'from-playthrough' to let the test pick the ending option. */
  z.object({ kind: z.literal('choose'), choiceId: IdSchema, option: z.union([IdSchema, z.literal('from-playthrough')]) }),
  /** Stand still for this many seconds (cutscenes, dialogue). */
  z.object({ kind: z.literal('wait'), seconds: z.number().positive() }),
]);

export const WalkthroughLegSchema = z.object({
  id: IdSchema,
  /** Spline id in this area's level. */
  splineId: IdSchema,
  hints: z.array(RouteHintSchema).default([]),
  /** Seconds the autopilot may take before the leg fails. */
  maxSeconds: z.number().positive(),
  /** Side content. Skipped unless the playthrough aims for 100%. */
  optional: z.boolean().default(false),
  then: z.array(WalkthroughStepSchema).default([]),
});

export const WalkthroughSchema = z.object({
  area: z.enum(AREA_IDS),
  legs: z.array(WalkthroughLegSchema).min(1),
});

export type Walkthrough = z.output<typeof WalkthroughSchema>;
export type WalkthroughInput = z.input<typeof WalkthroughSchema>;
export type WalkthroughLeg = z.output<typeof WalkthroughLegSchema>;
export type WalkthroughStep = z.output<typeof WalkthroughStepSchema>;
