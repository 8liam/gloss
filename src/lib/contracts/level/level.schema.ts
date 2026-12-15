import { z } from 'zod';
import { AREA_IDS, CHARACTER_IDS, MATERIAL_IDS, SKY_PRESET_IDS } from '../ids/ids.config';
import { IdSchema } from '../ids/ids.schema';
import {
  GLOSS_FIELD_MAX_RESOLUTION,
  GLOSS_FIELD_MIN_RESOLUTION,
  GLOSS_INITIAL_STATES,
  LEVEL_FORMAT_VERSION,
  ROUTE_KINDS,
  TRIGGER_KINDS,
} from './level.config';

/**
 * Level data format. All positions are Source units (1u = 1 inch, Y-up),
 * the same space @unsurf/cs-movement simulates in. Levels are data: an area
 * module exports a plain object that parses with LevelSchema.
 */

const finite = z.number();
export const Vec3Schema = z.tuple([finite, finite, finite]);
export const Vec2Schema = z.tuple([finite, finite]);
const id = IdSchema;

const MaterialIdSchema = z.enum(MATERIAL_IDS);

const brushCommon = {
  id: id.optional(),
  material: MaterialIdSchema,
  /** Collides with the player. False makes it render-only (decor). */
  solid: z.boolean().default(true),
  /** Free tags for presentation: 'surf', 'route', 'landmark', ... */
  tags: z.array(z.string()).default([]),
};

export const AabbBrushSchema = z.object({
  kind: z.literal('aabb'),
  min: Vec3Schema,
  max: Vec3Schema,
  ...brushCommon,
});

/** Oriented box. Rotation is Euler degrees, applied in YXZ order (yaw, pitch, roll). */
export const ObbBrushSchema = z.object({
  kind: z.literal('obb'),
  center: Vec3Schema,
  halfExtents: Vec3Schema,
  rotation: Vec3Schema,
  ...brushCommon,
});

/** Arbitrary convex brush: outward plane normals and distances (dot(n, p) = dist on the surface). */
export const PlanesBrushSchema = z.object({
  kind: z.literal('planes'),
  planes: z.array(z.object({ normal: Vec3Schema, dist: finite })).min(4),
  ...brushCommon,
});

export const BrushSchema = z.discriminatedUnion('kind', [AabbBrushSchema, ObbBrushSchema, PlanesBrushSchema]);

export const LadderSchema = z.object({
  id: id.optional(),
  min: Vec3Schema,
  max: Vec3Schema,
  /** Horizontal unit vector pointing away from the wall. */
  facing: Vec3Schema,
});

const entityCommon = { id, position: Vec3Schema };

export const EntitySchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('spawn'), ...entityCommon, yaw: finite }),
  z.object({ type: z.literal('checkpoint'), ...entityCommon, yaw: finite, radius: finite.positive() }),
  z.object({ type: z.literal('orb-pickup'), ...entityCommon, deliveryId: id, radius: finite.positive() }),
  z.object({ type: z.literal('orb-dropoff'), ...entityCommon, deliveryId: id, radius: finite.positive() }),
  z.object({
    type: z.literal('npc'),
    ...entityCommon,
    yaw: finite,
    characterId: z.enum(CHARACTER_IDS),
    /** Ambient line set id in story data; lines change as the district flattens. */
    ambientId: id.optional(),
    /** Dialogue id when the player interacts. */
    dialogueId: id.optional(),
  }),
  z.object({
    type: z.literal('flattener'),
    ...entityCommon,
    /** Patrol spline id. Flatteners hunt the player when within aggroRadius. */
    splineId: id,
    speed: finite.positive(),
    aggroRadius: finite.positive(),
  }),
  z.object({ type: z.literal('fish'), ...entityCommon, fishId: id }),
  z.object({ type: z.literal('gadget'), ...entityCommon, gadgetId: id }),
  z.object({ type: z.literal('wallpaper'), ...entityCommon, wallpaperId: id }),
  z.object({
    type: z.literal('prop'),
    ...entityCommon,
    propId: id,
    rotation: Vec3Schema.default([0, 0, 0]),
    scale: finite.positive().default(1),
  }),
  z.object({ type: z.literal('sound'), ...entityCommon, soundId: id, radius: finite.positive() }),
  /** Visual water plane. The library has no swimming; solid floors sit under water or a 'water' trigger respawns. */
  z.object({ type: z.literal('water'), ...entityCommon, size: Vec2Schema }),
  z.object({ type: z.literal('interact'), ...entityCommon, radius: finite.positive(), event: z.string() }),
]);

export const TriggerSchema = z.object({
  id,
  kind: z.enum(TRIGGER_KINDS),
  min: Vec3Schema,
  max: Vec3Schema,
  /** Event name fired on enter, for kind 'event'. */
  event: z.string().optional(),
  /** Target area for kind 'area-exit'. */
  targetArea: z.enum(AREA_IDS).optional(),
  /** Checkpoint entity id to respawn at, for kind 'kill' and 'water'. */
  checkpointId: id.optional(),
});

export const SplineSchema = z.object({
  id,
  points: z.array(Vec3Schema).min(2),
  closed: z.boolean().default(false),
});

export const RouteHintSchema = z.object({
  at: z.number().int().nonnegative(),
  action: z.enum(['jump', 'duck', 'hold-jump', 'release-jump', 'crouch-jump']),
});

/** A designed line through the level. 'fast-line' is the intended speed route the autopilot test drives. */
export const RouteSchema = z.object({
  id,
  kind: z.enum(ROUTE_KINDS),
  splineId: id,
  parSeconds: finite.positive(),
  /** Optional authored input hints at spline indices, for jumps and ducks the autopilot cannot infer. */
  hints: z.array(RouteHintSchema).default([]),
});

/**
 * Gloss field: a top-down grid over the level's XZ bounds. Each cell holds
 * 0 (flat) to 1 (glossy). The renderer samples it per fragment; the sim
 * paints it as the player moves fast.
 */
export const GlossFieldSchema = z.object({
  resolution: z.number().int().min(GLOSS_FIELD_MIN_RESOLUTION).max(GLOSS_FIELD_MAX_RESOLUTION),
  boundsMin: Vec2Schema,
  boundsMax: Vec2Schema,
  initial: z.enum(GLOSS_INITIAL_STATES),
  /** For 'mixed': rectangles (XZ) that start flat. */
  flatRegions: z.array(z.object({ min: Vec2Schema, max: Vec2Schema })).default([]),
});

const LevelObjectSchema = z.object({
  formatVersion: z.literal(LEVEL_FORMAT_VERSION),
  id: z.enum(AREA_IDS),
  name: z.string().min(1),
  sky: z.enum(SKY_PRESET_IDS),
  brushes: z.array(BrushSchema),
  ladders: z.array(LadderSchema).default([]),
  entities: z.array(EntitySchema),
  triggers: z.array(TriggerSchema).default([]),
  splines: z.array(SplineSchema).default([]),
  routes: z.array(RouteSchema).default([]),
  glossField: GlossFieldSchema,
  /** Y below which the player respawns at the last checkpoint. */
  killPlaneY: finite,
});

type Vec3 = readonly [number, number, number];
const inverted = (min: Vec3, max: Vec3): boolean => min[0] >= max[0] || min[1] >= max[1] || min[2] >= max[2];

/** Cross-reference checks: unique ids, valid refs, sane boxes, exactly one spawn. */
export const LevelSchema = LevelObjectSchema.superRefine((level, ctx) => {
  const issue = (message: string, path: (string | number)[]): void => {
    ctx.addIssue({ code: 'custom', message, path });
  };

  const entityIds = new Set<string>();
  level.entities.forEach((entity, i) => {
    if (entityIds.has(entity.id)) issue(`duplicate entity id "${entity.id}"`, ['entities', i, 'id']);
    entityIds.add(entity.id);
  });
  const splineIds = new Set(level.splines.map((spline) => spline.id));
  const checkpointIds = new Set(level.entities.filter((e) => e.type === 'checkpoint').map((e) => e.id));
  const pickups = new Set(level.entities.flatMap((e) => (e.type === 'orb-pickup' ? [e.deliveryId] : [])));
  const dropoffs = new Set(level.entities.flatMap((e) => (e.type === 'orb-dropoff' ? [e.deliveryId] : [])));

  const spawns = level.entities.filter((e) => e.type === 'spawn').length;
  if (spawns !== 1) issue(`expected exactly one spawn, found ${spawns}`, ['entities']);

  level.entities.forEach((entity, i) => {
    if (entity.type === 'flattener' && !splineIds.has(entity.splineId))
      issue(`unknown spline "${entity.splineId}"`, ['entities', i, 'splineId']);
  });
  pickups.forEach((d) => {
    if (!dropoffs.has(d)) issue(`orb pickup "${d}" has no dropoff`, ['entities']);
  });
  dropoffs.forEach((d) => {
    if (!pickups.has(d)) issue(`orb dropoff "${d}" has no pickup`, ['entities']);
  });

  level.brushes.forEach((brush, i) => {
    if (brush.kind === 'aabb' && inverted(brush.min, brush.max)) issue('aabb min must be below max', ['brushes', i]);
  });
  level.ladders.forEach((ladder, i) => {
    if (inverted(ladder.min, ladder.max)) issue('ladder min must be below max', ['ladders', i]);
  });

  const triggerIds = new Set<string>();
  level.triggers.forEach((trigger, i) => {
    if (triggerIds.has(trigger.id)) issue(`duplicate trigger id "${trigger.id}"`, ['triggers', i, 'id']);
    triggerIds.add(trigger.id);
    if (inverted(trigger.min, trigger.max)) issue('trigger min must be below max', ['triggers', i]);
    if (trigger.checkpointId && !checkpointIds.has(trigger.checkpointId))
      issue(`unknown checkpoint "${trigger.checkpointId}"`, ['triggers', i, 'checkpointId']);
    if (trigger.kind === 'area-exit' && !trigger.targetArea) issue('area-exit needs targetArea', ['triggers', i]);
    if (trigger.kind === 'event' && !trigger.event) issue('event trigger needs event', ['triggers', i]);
  });

  level.routes.forEach((route, i) => {
    if (!splineIds.has(route.splineId)) issue(`unknown spline "${route.splineId}"`, ['routes', i, 'splineId']);
  });
  if (level.routes.filter((r) => r.kind === 'fast-line').length < 1) issue('level needs a fast-line route', ['routes']);

  const { boundsMin, boundsMax } = level.glossField;
  if (boundsMin[0] >= boundsMax[0] || boundsMin[1] >= boundsMax[1])
    issue('gloss field boundsMin must be below boundsMax', ['glossField']);
});
