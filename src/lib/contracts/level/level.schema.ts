import { z } from 'zod';
import { AREA_IDS, CHARACTER_IDS, MATERIAL_IDS, SKY_PRESET_IDS } from '../ids/ids.config';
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

const finite = z.number().finite();
export const Vec3Schema = z.tuple([finite, finite, finite]);
export const Vec2Schema = z.tuple([finite, finite]);
const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'kebab-case id');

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
  z.object({ type: z.literal('orb-pickup'), ...entityCommon, deliveryId: id }),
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

/** A designed line through the level. 'fast-line' is the intended speed route the autopilot test drives. */
export const RouteSchema = z.object({
  id,
  kind: z.enum(ROUTE_KINDS),
  splineId: id,
  parSeconds: finite.positive(),
  /** Optional authored input hints at spline indices, for jumps and ducks the autopilot cannot infer. */
  hints: z
    .array(z.object({ at: z.number().int().nonnegative(), action: z.enum(['jump', 'duck', 'hold-jump', 'release-jump', 'crouch-jump']) }))
    .default([]),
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

export const LevelSchema = z.object({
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
