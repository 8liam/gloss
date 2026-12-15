import type { MaterialId } from '../../contracts';

export const MESHING_CONFIG = {
  /** Source units; plane-hull vertex tolerance. */
  planeEpsilon: 1e-3,
  /** Metres. Brushes are merged per material per XZ cell so frustum culling still bites. */
  chunkSize: 48,
  /** Materials that never cast shadows (light passes through). */
  noShadowMaterials: ['glass', 'water', 'cloud'] satisfies MaterialId[],
} as const;

/** Ladder visuals, metres. */
export const LADDER_CONFIG = {
  railRadius: 0.035,
  rungRadius: 0.025,
  rungSpacing: 0.3,
  railMaterial: 'chrome',
  rungMaterial: 'glossy-plastic',
} as const satisfies { railMaterial: MaterialId; rungMaterial: MaterialId; [key: string]: unknown };
