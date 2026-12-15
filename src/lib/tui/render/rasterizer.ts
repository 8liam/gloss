import { toViewInto } from './camera';
import type { SceneFace, ViewBasis } from './render.types';

/** Most vertices a clipped face can have: the brush faces are quads or small hulls. */
const MAX_VERTS = 32;

/**
 * A new pixel must be this much nearer (as a ratio of 1/depth) to replace the
 * one drawn. Coplanar faces of overlapping brushes then keep the first face
 * drawn instead of flickering between materials row by row.
 */
const DEPTH_TIE = 1 + 1e-4;

/** Called for each covered pixel of a blended face, after the depth test. */
export type PixelVisitor = (index: number, px: number, py: number, inverseDepth: number) => void;

/**
 * Scanline rasterizer for convex polygons with a z-buffer. Depth is stored as
 * 1 / view depth (affine in screen space), 0 = nothing drawn. Edges use
 * half-open spans so neighbouring faces never cover a pixel twice.
 */
export class Rasterizer {
  width = 0;
  height = 0;
  depth = new Float32Array(0);
  faceId = new Int32Array(0);
  private readonly viewX = new Float64Array(MAX_VERTS);
  private readonly viewY = new Float64Array(MAX_VERTS);
  private readonly viewZ = new Float64Array(MAX_VERTS);
  private readonly clipX = new Float64Array(MAX_VERTS);
  private readonly clipY = new Float64Array(MAX_VERTS);
  private readonly clipZ = new Float64Array(MAX_VERTS);
  private readonly sx = new Float64Array(MAX_VERTS);
  private readonly sy = new Float64Array(MAX_VERTS);
  private readonly iz = new Float64Array(MAX_VERTS);
  private readonly point = new Float64Array(3);

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.depth = new Float32Array(width * height);
    this.faceId = new Int32Array(width * height);
  }

  clear(): void {
    this.depth.fill(0);
    this.faceId.fill(-1);
  }

  /**
   * Draw one face. Opaque faces write depth and `id`; with a `visit`
   * callback the face is depth-tested only and each pixel goes to `visit`.
   * Returns false when nothing of the face is in front of the near plane.
   */
  drawFace(basis: ViewBasis, face: SceneFace, id: number, near: number, visit?: PixelVisitor): boolean {
    const count = Math.min(face.count, MAX_VERTS - 1);
    let anyInFront = false;
    const point = this.point;
    for (let i = 0; i < count; i++) {
      toViewInto(basis, face.verts[i * 3] ?? 0, face.verts[i * 3 + 1] ?? 0, face.verts[i * 3 + 2] ?? 0, point);
      const vz = point[2] ?? 0;
      this.viewX[i] = point[0] ?? 0;
      this.viewY[i] = point[1] ?? 0;
      this.viewZ[i] = vz;
      if (vz >= near) anyInFront = true;
    }
    if (!anyInFront) return false;
    const clipped = this.clipNear(count, near);
    if (clipped < 3) return false;
    for (let i = 0; i < clipped; i++) {
      const z = this.clipZ[i] ?? near;
      const inverse = 1 / z;
      this.sx[i] = basis.halfWidth + (this.clipX[i] ?? 0) * inverse * basis.focal;
      this.sy[i] = basis.halfHeight - (this.clipY[i] ?? 0) * inverse * basis.focal;
      this.iz[i] = inverse;
    }
    this.fill(clipped, id, visit);
    return true;
  }

  /** Sutherland-Hodgman against depth >= near. Writes clipX/Y/Z, returns the vertex count. */
  private clipNear(count: number, near: number): number {
    let out = 0;
    for (let i = 0; i < count && out < MAX_VERTS - 1; i++) {
      const j = (i + 1) % count;
      const ax = this.viewX[i] ?? 0;
      const ay = this.viewY[i] ?? 0;
      const az = this.viewZ[i] ?? 0;
      const bx = this.viewX[j] ?? 0;
      const by = this.viewY[j] ?? 0;
      const bz = this.viewZ[j] ?? 0;
      const aIn = az >= near;
      const bIn = bz >= near;
      if (aIn) {
        this.clipX[out] = ax;
        this.clipY[out] = ay;
        this.clipZ[out] = az;
        out++;
      }
      if (aIn !== bIn && out < MAX_VERTS - 1) {
        const t = (near - az) / (bz - az);
        this.clipX[out] = ax + (bx - ax) * t;
        this.clipY[out] = ay + (by - ay) * t;
        this.clipZ[out] = near;
        out++;
      }
    }
    return out;
  }

  private fill(count: number, id: number, visit?: PixelVisitor): void {
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < count; i++) {
      const y = this.sy[i] ?? 0;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    // A NaN or infinite vertex (degenerate input) would make the row loop run forever or not at all.
    if (!Number.isFinite(minY) || !Number.isFinite(maxY)) return;
    const rowStart = Math.max(0, Math.ceil(minY - 0.5));
    const rowEnd = Math.min(this.height - 1, Math.ceil(maxY - 0.5) - 1);
    const width = this.width;
    const depth = this.depth;
    const faceId = this.faceId;
    for (let py = rowStart; py <= rowEnd; py++) {
      const yc = py + 0.5;
      let xl = Infinity;
      let xr = -Infinity;
      let izl = 0;
      let izr = 0;
      for (let i = 0; i < count; i++) {
        const j = i + 1 === count ? 0 : i + 1;
        const ay = this.sy[i] ?? 0;
        const by = this.sy[j] ?? 0;
        if (ay === by) continue;
        const top = ay < by ? ay : by;
        const bottom = ay < by ? by : ay;
        if (yc < top || yc >= bottom) continue;
        const t = (yc - ay) / (by - ay);
        const ax = this.sx[i] ?? 0;
        const x = ax + ((this.sx[j] ?? 0) - ax) * t;
        const aiz = this.iz[i] ?? 0;
        const iz = aiz + ((this.iz[j] ?? 0) - aiz) * t;
        if (x < xl) {
          xl = x;
          izl = iz;
        }
        if (x > xr) {
          xr = x;
          izr = iz;
        }
      }
      if (xr <= xl) continue;
      const colStart = Math.max(0, Math.ceil(xl - 0.5));
      const colEnd = Math.min(width - 1, Math.ceil(xr - 0.5) - 1);
      if (colEnd < colStart) continue;
      const slope = (izr - izl) / (xr - xl);
      let iz = izl + (colStart + 0.5 - xl) * slope;
      let index = py * width + colStart;
      for (let px = colStart; px <= colEnd; px++, index++, iz += slope) {
        if (iz <= (depth[index] ?? 0) * DEPTH_TIE) continue;
        if (visit) visit(index, px, py, iz);
        else {
          depth[index] = iz;
          faceId[index] = id;
        }
      }
    }
  }
}
