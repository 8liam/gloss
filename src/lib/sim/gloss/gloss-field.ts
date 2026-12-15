import type { GlossFieldSpec, GlossFieldView } from '../../contracts';
import { GLOSS_PAINT as P } from './gloss.config';

type DirtyRect = { x0: number; z0: number; x1: number; z1: number };

/** Live gloss grid: row-major (z * resolution + x) over the level's XZ bounds. */
export class GlossField implements GlossFieldView {
  readonly resolution: number;
  readonly boundsMin: readonly [number, number];
  readonly boundsMax: readonly [number, number];
  readonly cells: Float32Array;
  dirty: DirtyRect | null = null;
  private readonly initiallyFlat: Uint8Array;
  private readonly flatTotal: number;
  private restoredCount = 0;
  private readonly cellSize: readonly [number, number];

  constructor(spec: GlossFieldSpec) {
    const n = spec.resolution;
    this.resolution = n;
    this.boundsMin = spec.boundsMin;
    this.boundsMax = spec.boundsMax;
    this.cellSize = [(spec.boundsMax[0] - spec.boundsMin[0]) / n, (spec.boundsMax[1] - spec.boundsMin[1]) / n];
    this.cells = new Float32Array(n * n);
    this.initiallyFlat = new Uint8Array(n * n);
    let flat = 0;
    for (let z = 0; z < n; z++) {
      for (let x = 0; x < n; x++) {
        const isFlat = this.startsFlat(spec, x, z);
        this.cells[z * n + x] = isFlat ? 0 : 1;
        this.initiallyFlat[z * n + x] = isFlat ? 1 : 0;
        if (isFlat) flat++;
      }
    }
    this.flatTotal = flat;
  }

  private startsFlat(spec: GlossFieldSpec, x: number, z: number): boolean {
    if (spec.initial === 'flat') return true;
    if (spec.initial === 'glossy') return false;
    const [cx, cz] = this.cellCentre(x, z);
    return spec.flatRegions.some((r) => cx >= r.min[0] && cx <= r.max[0] && cz >= r.min[1] && cz <= r.max[1]);
  }

  cellCentre(x: number, z: number): [number, number] {
    return [this.boundsMin[0] + (x + 0.5) * this.cellSize[0], this.boundsMin[1] + (z + 0.5) * this.cellSize[1]];
  }

  /** Value at a world XZ point, or null outside the bounds. */
  sample(wx: number, wz: number): number | null {
    const x = Math.floor((wx - this.boundsMin[0]) / this.cellSize[0]);
    const z = Math.floor((wz - this.boundsMin[1]) / this.cellSize[1]);
    if (x < 0 || z < 0 || x >= this.resolution || z >= this.resolution) return null;
    return this.cells[z * this.resolution + x] ?? null;
  }

  /** 0..100: share of initially flat cells now at or above the restore threshold. */
  get restoredPercent(): number {
    return this.flatTotal === 0 ? 100 : (100 * this.restoredCount) / this.flatTotal;
  }

  /** Paints a disc toward 1 with linear falloff. `amount` is the centre gain this call. */
  paint(wx: number, wz: number, radius: number, amount: number): void {
    const n = this.resolution;
    const x0 = Math.max(0, Math.floor((wx - radius - this.boundsMin[0]) / this.cellSize[0]));
    const x1 = Math.min(n - 1, Math.floor((wx + radius - this.boundsMin[0]) / this.cellSize[0]));
    const z0 = Math.max(0, Math.floor((wz - radius - this.boundsMin[1]) / this.cellSize[1]));
    const z1 = Math.min(n - 1, Math.floor((wz + radius - this.boundsMin[1]) / this.cellSize[1]));
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const i = z * n + x;
        const before = this.cells[i] ?? 0;
        if (before >= 1) continue;
        const [cx, cz] = this.cellCentre(x, z);
        const d = Math.hypot(cx - wx, cz - wz);
        if (d > radius) continue;
        const after = Math.min(1, before + amount * (1 - d / radius));
        this.cells[i] = after;
        this.markDirty(x, z);
        if (this.initiallyFlat[i] === 1 && before < P.restoreThreshold && after >= P.restoreThreshold) this.restoredCount++;
      }
    }
  }

  private markDirty(x: number, z: number): void {
    const d = this.dirty;
    if (!d) {
      this.dirty = { x0: x, z0: z, x1: x, z1: z };
      return;
    }
    d.x0 = Math.min(d.x0, x);
    d.z0 = Math.min(d.z0, z);
    d.x1 = Math.max(d.x1, x);
    d.z1 = Math.max(d.z1, z);
  }

  clearDirty(): void {
    this.dirty = null;
  }
}
