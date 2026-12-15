import type { z } from 'zod';
import type {
  BrushSchema,
  EntitySchema,
  GlossFieldSchema,
  LadderSchema,
  LevelSchema,
  RouteSchema,
  SplineSchema,
  TriggerSchema,
  Vec2Schema,
  Vec3Schema,
} from './level.schema';

/** Parsed (output) types: defaults applied. */
export type Level = z.output<typeof LevelSchema>;
/** Authoring (input) type: what an area module writes before parsing. */
export type LevelInput = z.input<typeof LevelSchema>;
export type LevelBrush = z.output<typeof BrushSchema>;
export type LevelLadder = z.output<typeof LadderSchema>;
export type LevelEntity = z.output<typeof EntitySchema>;
export type LevelEntityType = LevelEntity['type'];
export type LevelTrigger = z.output<typeof TriggerSchema>;
export type LevelSpline = z.output<typeof SplineSchema>;
export type LevelRoute = z.output<typeof RouteSchema>;
export type GlossFieldSpec = z.output<typeof GlossFieldSchema>;
export type Vec3Tuple = z.output<typeof Vec3Schema>;
export type Vec2Tuple = z.output<typeof Vec2Schema>;

export type EntityOf<T extends LevelEntityType> = Extract<LevelEntity, { type: T }>;
