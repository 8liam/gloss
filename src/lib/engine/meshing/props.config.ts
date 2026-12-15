import type { MaterialId } from '../../contracts';

/** Procedural primitive kinds props are built from. */
export const PROP_PRIMITIVES = ['sphere', 'cylinder', 'cone', 'torus', 'box', 'capsule'] as const;
export type PropPrimitive = (typeof PROP_PRIMITIVES)[number];

export interface PropPart {
  readonly primitive: PropPrimitive;
  /** Metres: sphere [r], cylinder/cone [r, h], torus [r, tube], box [w, h, d], capsule [r, h]. */
  readonly size: readonly number[];
  /** Metres, relative to the entity position. */
  readonly offset: readonly [number, number, number];
  /** Euler degrees, XYZ. */
  readonly rotation?: readonly [number, number, number];
  readonly material: MaterialId;
}

/**
 * Procedural prop library. Entities of type 'prop' look up propId here; each
 * part renders as one InstancedMesh shared by every prop of that id.
 * Unknown ids fall back to FALLBACK_PROP_ID.
 */
export const PROP_LIBRARY = {
  'palm-tree': [
    { primitive: 'cylinder', size: [0.18, 5], offset: [0, 2.5, 0], rotation: [0, 0, 4], material: 'wood' },
    { primitive: 'sphere', size: [1.5], offset: [0.2, 5.3, 0], material: 'foliage' },
    { primitive: 'sphere', size: [1.1], offset: [-0.9, 4.9, 0.6], material: 'foliage' },
    { primitive: 'sphere', size: [1], offset: [0.9, 4.8, -0.7], material: 'foliage' },
  ],
  'glass-orb': [
    { primitive: 'sphere', size: [1.2], offset: [0, 1.6, 0], material: 'glass' },
    { primitive: 'cylinder', size: [0.5, 0.4], offset: [0, 0.2, 0], material: 'chrome' },
  ],
  'beach-umbrella': [
    { primitive: 'cylinder', size: [0.05, 2.6], offset: [0, 1.3, 0], material: 'chrome' },
    { primitive: 'cone', size: [1.6, 0.7], offset: [0, 2.7, 0], material: 'glossy-plastic' },
  ],
  buoy: [
    { primitive: 'torus', size: [0.6, 0.22], offset: [0, 0.1, 0], rotation: [90, 0, 0], material: 'glossy-plastic' },
  ],
  'bubble-cluster': [
    { primitive: 'sphere', size: [0.8], offset: [0, 0.8, 0], material: 'glass' },
    { primitive: 'sphere', size: [0.5], offset: [0.9, 1.6, 0.3], material: 'glass' },
    { primitive: 'sphere', size: [0.35], offset: [-0.5, 2.1, -0.4], material: 'glass' },
  ],
} as const satisfies Record<string, readonly PropPart[]>;

export type PropId = keyof typeof PROP_LIBRARY;
export const FALLBACK_PROP_ID: PropId = 'glass-orb';

/** Gameplay entity markers. Metres. */
export const ENTITY_VISUALS = {
  checkpoint: { primitive: 'torus', size: [1.2, 0.08], offset: [0, 1.4, 0], rotation: [0, 0, 0], material: 'glass' },
  orb: { primitive: 'sphere', size: [0.45], offset: [0, 1.2, 0], material: 'screen' },
  collectible: { primitive: 'sphere', size: [0.3], offset: [0, 1, 0], material: 'chrome' },
  npc: { primitive: 'capsule', size: [0.35, 1.1], offset: [0, 0.9, 0], material: 'glossy-plastic' },
  flattener: { primitive: 'box', size: [1.2, 1.2, 1.2], offset: [0, 1, 0], material: 'concrete' },
  /** Route ghost playback (Dash or the player's best). Offset lifts the capsule from feet to body centre. */
  ghost: { primitive: 'capsule', size: [0.35, 1.1], offset: [0, 0.9, 0], material: 'glass' },
} as const satisfies Record<string, PropPart>;

/** Segments for procedural primitives. */
export const PRIMITIVE_DETAIL = { radial: 24, height: 1, sphereW: 24, sphereH: 16, torusTube: 12, torusRadial: 32 } as const;
