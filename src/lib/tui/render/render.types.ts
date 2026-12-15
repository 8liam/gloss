import type { CharacterId, LevelEntityType, MaterialId, SkyPresetId } from '../../contracts';

/** A world-space vector in Source units (Y-up). */
export type Vec3 = [number, number, number];

/** One convex polygon of a brush, in Source units. */
export interface BrushFace {
  readonly verts: readonly Vec3[];
  /** Outward unit normal. */
  readonly normal: Vec3;
}

/** A face ready to draw: flat arrays and precomputed shading inputs. */
export interface SceneFace {
  /** x, y, z per vertex. */
  readonly verts: Float64Array;
  readonly count: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly material: MaterialId;
  /** Drawn in the blended pass after opaque geometry (glass, water). */
  readonly translucent: boolean;
  /** Base colour, 0..1 per channel. */
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly yMin: number;
  readonly yMax: number;
  /** Bounding sphere for frustum culling. */
  readonly cx: number;
  readonly cy: number;
  readonly cz: number;
  readonly radius: number;
}

export type SpriteKind = 'npc' | 'flattener' | 'orb' | 'dropoff' | 'fish' | 'gadget' | 'wallpaper' | 'ghost' | 'barrier';

/** A billboard drawn after geometry. */
export interface SceneSprite {
  readonly id: string;
  readonly kind: SpriteKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly character?: CharacterId;
  /** Hunting flattener, for its accent eye. */
  readonly alert?: boolean;
}

/** Everything static about an area that the renderer needs, built once per area. */
export interface Scene {
  readonly sky: SkyPresetId;
  readonly opaque: readonly SceneFace[];
  readonly translucent: readonly SceneFace[];
  /** Entities that never move (NPCs, collectibles, orbs), by type. */
  readonly statics: readonly (SceneSprite & { readonly entityType: LevelEntityType })[];
}

/** The view to draw from: eye in Source units, angles in degrees (library convention). */
export interface CameraPose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly pitch: number;
  /** Horizontal field of view in degrees. */
  readonly fov: number;
}

/** A camera ready to project: basis vectors and focal length in pixels. */
export interface ViewBasis {
  readonly ex: number;
  readonly ey: number;
  readonly ez: number;
  /** Right, up and forward unit vectors. */
  readonly rx: number;
  readonly ry: number;
  readonly rz: number;
  readonly ux: number;
  readonly uy: number;
  readonly uz: number;
  readonly fx: number;
  readonly fy: number;
  readonly fz: number;
  /** Focal length in pixels. */
  readonly focal: number;
  readonly halfWidth: number;
  readonly halfHeight: number;
  /** Frustum side slopes (half size / focal) and their plane normal lengths, per frame. */
  readonly sideX: number;
  readonly sideY: number;
  readonly sideNormX: number;
  readonly sideNormY: number;
}

/** What the gloss field looks like to the renderer: 0 flat, 1 glossy. */
export interface GlossSampler {
  sample(x: number, z: number): number;
}

/** Per-frame dynamic inputs on top of the static scene. */
export interface RenderInput {
  readonly camera: CameraPose;
  readonly gloss: GlossSampler;
  readonly sprites: readonly SceneSprite[];
  /** 0..1 speed factor for speed lines. */
  readonly speedFactor: number;
  /** 0, 1 or 2 strikes: screen edges go flat. */
  readonly strikes: number;
  /** Seconds, for animated effects. */
  readonly time: number;
  /** Speed lines and other motion off. */
  readonly reducedMotion: boolean;
}
