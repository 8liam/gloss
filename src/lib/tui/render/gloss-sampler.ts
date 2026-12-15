import type { GlossFieldView } from '../../contracts';
import { GLOSS_OUTSIDE_VALUE } from '../../engine/gloss-field/gloss-field.config';
import type { GlossSampler } from './render.types';

/** Bilinear reads of the live gloss field. Outside the bounds is glossy, as in the browser. */
export function glossSampler(field: GlossFieldView): GlossSampler {
  const n = field.resolution;
  const [minX, minZ] = field.boundsMin;
  const sx = n / (field.boundsMax[0] - minX);
  const sz = n / (field.boundsMax[1] - minZ);
  const cells = field.cells;
  return {
    sample(x: number, z: number): number {
      const fx = (x - minX) * sx - 0.5;
      const fz = (z - minZ) * sz - 0.5;
      if (fx < -0.5 || fz < -0.5 || fx > n - 0.5 || fz > n - 0.5) return GLOSS_OUTSIDE_VALUE;
      const x0 = Math.max(0, Math.min(n - 1, Math.floor(fx)));
      const z0 = Math.max(0, Math.min(n - 1, Math.floor(fz)));
      const x1 = Math.min(n - 1, x0 + 1);
      const z1 = Math.min(n - 1, z0 + 1);
      const tx = Math.max(0, Math.min(1, fx - x0));
      const tz = Math.max(0, Math.min(1, fz - z0));
      const a = cells[z0 * n + x0] ?? GLOSS_OUTSIDE_VALUE;
      const b = cells[z0 * n + x1] ?? GLOSS_OUTSIDE_VALUE;
      const c = cells[z1 * n + x0] ?? GLOSS_OUTSIDE_VALUE;
      const d = cells[z1 * n + x1] ?? GLOSS_OUTSIDE_VALUE;
      return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
    },
  };
}

/** Everything glossy: menus and tests with no field. */
export const ALL_GLOSSY: GlossSampler = { sample: () => GLOSS_OUTSIDE_VALUE };
