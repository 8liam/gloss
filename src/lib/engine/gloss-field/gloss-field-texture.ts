import { ClampToEdgeWrapping, DataTexture, LinearFilter, RedFormat, UnsignedByteType, Vector2 } from 'three/webgpu';
import { float, positionWorld, select, texture, uniform } from 'three/tsl';
import { toMetres, type GlossFieldSpec, type GlossFieldView } from '../../contracts';
import { GLOSS_BYTE_MAX, GLOSS_INITIAL_VALUES, GLOSS_OUTSIDE_VALUE } from './gloss-field.config';

function createDataTexture(resolution: number): DataTexture {
  const data = new Uint8Array(resolution * resolution).fill(GLOSS_BYTE_MAX);
  const tex = new DataTexture(data, resolution, resolution, RedFormat, UnsignedByteType);
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearFilter;
  tex.wrapS = ClampToEdgeWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * World-XZ gloss texture built from the level's GlossFieldSpec and kept in
 * sync with the sim's GlossFieldView. `glossNode` is the per-fragment gloss
 * value (0 flat, 1 glossy) every material samples.
 *
 * Upload: only the dirty rect is copied from the view into the CPU buffer
 * (the whole field when the view's resolution or bounds changed).
 * three's WebGPU renderer has no partial texture upload, so the GPU copy is
 * the whole (at most 512x512 R8 = 256 KiB) texture, once per dirty frame.
 */
export class GlossFieldTexture {
  private tex: DataTexture = createDataTexture(1);
  private readonly boundsMin = uniform(new Vector2(0, 0));
  private readonly boundsInvSize = uniform(new Vector2(0, 0));
  private readonly uv = positionWorld.xz.sub(this.boundsMin).mul(this.boundsInvSize);
  /** The sampled node itself: swapping its `.value` retargets every material. */
  private readonly sampled = texture(this.tex, this.uv);
  private resolution = 1;
  /** Source-unit bounds of the loaded field: [minX, minZ, maxX, maxZ]. */
  private readonly bounds: [number, number, number, number] = [0, 0, 0, 0];

  /** Per-fragment gloss, 0..1. Outside the field bounds it reads GLOSS_OUTSIDE_VALUE. */
  readonly glossNode = select(
    this.uv.x.greaterThanEqual(0).and(this.uv.x.lessThanEqual(1)).and(this.uv.y.greaterThanEqual(0)).and(this.uv.y.lessThanEqual(1)),
    this.sampled.r,
    float(GLOSS_OUTSIDE_VALUE),
  );

  /** Rebuild from level data. Bounds are Source units; stored as metres. */
  load(spec: GlossFieldSpec): void {
    const res = spec.resolution;
    if (res !== this.resolution) {
      const old = this.tex;
      this.tex = createDataTexture(res);
      this.sampled.value = this.tex;
      old.dispose();
      this.resolution = res;
    }
    const [minX, minZ] = spec.boundsMin;
    const [maxX, maxZ] = spec.boundsMax;
    this.bounds[0] = minX;
    this.bounds[1] = minZ;
    this.bounds[2] = maxX;
    this.bounds[3] = maxZ;
    this.boundsMin.value.set(toMetres(minX), toMetres(minZ));
    this.boundsInvSize.value.set(1 / toMetres(maxX - minX), 1 / toMetres(maxZ - minZ));

    const data = this.bytes();
    const base = spec.initial === 'flat' ? GLOSS_INITIAL_VALUES.flat : GLOSS_INITIAL_VALUES.glossy;
    data.fill(Math.round(base * GLOSS_BYTE_MAX));
    if (spec.initial === 'mixed') {
      const cellW = (maxX - minX) / res;
      const cellD = (maxZ - minZ) / res;
      for (const region of spec.flatRegions) {
        const x0 = Math.max(0, Math.floor((region.min[0] - minX) / cellW));
        const x1 = Math.min(res - 1, Math.ceil((region.max[0] - minX) / cellW) - 1);
        const z0 = Math.max(0, Math.floor((region.min[1] - minZ) / cellD));
        const z1 = Math.min(res - 1, Math.ceil((region.max[1] - minZ) / cellD) - 1);
        for (let z = z0; z <= z1; z++) data.fill(0, z * res + x0, z * res + x1 + 1);
      }
    }
    this.tex.needsUpdate = true;
  }

  /**
   * Copy the view's dirty rect into the texture and clear it. No-op when clean.
   * If the view's resolution or bounds differ from the loaded field, the texture is
   * rebuilt and every cell is copied, dirty or not.
   */
  upload(view: GlossFieldView): void {
    const mismatch =
      view.resolution !== this.resolution ||
      view.boundsMin[0] !== this.bounds[0] ||
      view.boundsMin[1] !== this.bounds[1] ||
      view.boundsMax[0] !== this.bounds[2] ||
      view.boundsMax[1] !== this.bounds[3];
    if (mismatch) {
      this.load({
        resolution: view.resolution,
        boundsMin: [view.boundsMin[0], view.boundsMin[1]],
        boundsMax: [view.boundsMax[0], view.boundsMax[1]],
        initial: 'glossy',
        flatRegions: [],
      });
      const last = view.resolution - 1;
      this.copyRect(view, 0, 0, last, last);
      view.clearDirty();
      return;
    }
    const dirty = view.dirty;
    if (!dirty) return;
    this.copyRect(view, dirty.x0, dirty.z0, dirty.x1, dirty.z1);
    view.clearDirty();
  }

  private copyRect(view: GlossFieldView, rx0: number, rz0: number, rx1: number, rz1: number): void {
    const res = this.resolution;
    const data = this.bytes();
    const x0 = Math.max(0, rx0);
    const x1 = Math.min(res - 1, rx1);
    const z0 = Math.max(0, rz0);
    const z1 = Math.min(res - 1, rz1);
    for (let z = z0; z <= z1; z++) {
      const row = z * res;
      for (let x = x0; x <= x1; x++) {
        const v = view.cells[row + x] ?? GLOSS_OUTSIDE_VALUE;
        data[row + x] = Math.round(Math.min(1, Math.max(0, v)) * GLOSS_BYTE_MAX);
      }
    }
    this.tex.needsUpdate = true;
  }

  /** Test hook: the CPU-side byte buffer. */
  debugBytes(): Readonly<Uint8Array> {
    return this.bytes();
  }

  dispose(): void {
    this.tex.dispose();
  }

  private bytes(): Uint8Array {
    const data: unknown = this.tex.image.data;
    if (!(data instanceof Uint8Array)) throw new Error('gloss texture lost its byte buffer');
    return data;
  }
}
