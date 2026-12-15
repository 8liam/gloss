import type { GlossFieldSpec, GlossFieldView } from '../../contracts';
import { GLOSS_PAINT as P, RESTORE_COMPLETE_RATIO } from './gloss.config';
import type { PaintableTest } from './paintable-mask';

type DirtyRect = { x0: number; z0: number; x1: number; z1: number };

/** Live gloss grid: row-major (z * resolution + x) over the level's XZ bounds. */
export class GlossField implements GlossFieldView {
  readonly resolution: number;
  readonly boundsMin: readonly [number, number];
  readonly boundsMax: readonly [number, number];
  readonly cells: Float32Array;
  dirty: DirtyRect | null = null;
  /** 1 for cells that start flat and count toward restoredPercent. */
  private readonly counted: Uint8Array;
  private readonly flatTotal: number;
  private restoredCount = 0;
  private readonly cellSize: readonly [number, number];

  /** `isPaintable` filters which flat cells count; without it every flat cell counts. */
  constructor(spec: GlossFieldSpec, isPaintable?: PaintableTest) {
    const n = spec.resolution;
    this.resolution = n;
    this.boundsMin = spec.boundsMin;
    this.boundsMax = spec.boundsMax;
    this.cellSize = [(spec.boundsMax[0] - spec.boundsMin[0]) / n, (spec.boundsMax[1] - spec.boundsMin[1]) / n];
    this.cells = new Float32Array(n * n);
    this.counted = new Uint8Array(n * n);
    let flat = 0;
    for (let z = 0; z < n; z++) {
      for (let x = 0; x < n; x++) {
        const isFlat = this.startsFlat(spec, x, z);
        this.cells[z * n + x] = isFlat ? 0 : 1;
        if (!isFlat || (isPaintable && !isPaintable(...this.cellCentre(x, z)))) continue;
        this.counted[z * n + x] = 1;
        flat++;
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

  /** Initially flat cells over reachable ground: the cells restoredPercent counts. */
  get paintableCount(): number {
    return this.flatTotal;
  }

  /** 0..100: restored paintable flat cells, where RESTORE_COMPLETE_RATIO of them reads 100. */
  get restoredPercent(): number {
    if (this.flatTotal === 0) return 100;
    return Math.min(100, (100 * this.restoredCount) / (this.flatTotal * RESTORE_COMPLETE_RATIO));
  }

  /** Paints a disc toward 1 with linear falloff. `amount` is the centre gain this call. */
  paint(wx: number, wz: number, radius: number, amount: number): void {
    const n = this.resolution;
    const x0 = Math.max(0, Math.floor((wx - radius - this.boundsMin[0]) / this.cellSize[0]));
    const x1 = Math.min(n - 1, Math.floor((wx + radius - this.boundsMin[0]) / this.cellSize[0]));
    const z0 = Math.max(0, Math.floor((wz - radius - this.boundsMin[1]) / this.cellSize[1]));
    const z1 = Math.min(n - 1, Math.floor((wz + radius - this.boundsMin[1]) / this.cellSize[1]));
    const r2 = radius * radius;
    const [sx, sz] = this.cellSize;
    for (let z = z0; z <= z1; z++) {
      const dz = this.boundsMin[1] + (z + 0.5) * sz - wz;
      const dz2 = dz * dz;
      if (dz2 > r2) continue;
      for (let x = x0; x <= x1; x++) {
        const dx = this.boundsMin[0] + (x + 0.5) * sx - wx;
        const d2 = dx * dx + dz2;
        if (d2 > r2) continue;
        const i = z * n + x;
        const before = this.cells[i] ?? 0;
        if (before >= 1) continue;
        const after = Math.min(1, before + amount * (1 - Math.sqrt(d2) / radius));
        this.cells[i] = after;
        this.markDirty(x, z);
        if (this.counted[i] === 1 && before < P.restoreThreshold && after >= P.restoreThreshold) this.restoredCount++;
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
