import type { Node } from 'three/webgpu';
import type { MaterialId } from '../../contracts';

export type FloatNode = Node<'float'>;
export type Vec3Node = Node<'vec3'>;

/**
 * The glossy surface a material would show at full gloss. Every node is
 * evaluated per fragment. A GlossBlend turns it into what is drawn.
 */
export interface SurfaceNodes {
  readonly color: Vec3Node;
  readonly roughness: FloatNode;
  readonly metalness: FloatNode;
  readonly clearcoat: FloatNode;
  readonly emissive: Vec3Node;
  /** Specular strength, 0 kills highlights and env reflection on physical materials. */
  readonly specular: FloatNode;
  readonly iridescence: FloatNode;
}

export interface GlossBlendContext {
  readonly materialId: MaterialId;
  /** Per-fragment gloss from the world-XZ field, 0 flat, 1 glossy. */
  readonly gloss: FloatNode;
}

/**
 * Injection point for src/lib/gloss: maps the glossy surface and the gloss
 * value to the drawn surface. The factory ships a placeholder (desaturate,
 * kill specular); the real cross-fade shader replaces it via setGlossBlend.
 */
export type GlossBlend = (surface: SurfaceNodes, context: GlossBlendContext) => SurfaceNodes;

/** Per-volume caustic uniforms the factory exposes to the water system. */
export interface CausticVolume {
  /** Metres: minX, minZ, maxX, maxZ. */
  readonly rect: readonly [number, number, number, number];
  /** Water surface height in metres. */
  readonly surfaceY: number;
}
