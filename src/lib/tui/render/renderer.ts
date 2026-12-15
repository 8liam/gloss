import { SKY_PRESETS } from '../../engine/sky/sky.config';
import { project, sphereVisible, toView, viewBasis } from './camera';
import { blue, green, luminance, mix, packUnit, red, smoothstep } from './color';
import { Rasterizer, type PixelVisitor } from './rasterizer';
import { FLAT_PALETTE, MATERIAL_LOOKS, MOTION_CONFIG, RENDER_CONFIG as C } from './render.config';
import type { RenderInput, Scene, SceneFace, ViewBasis } from './render.types';
import { drawSprites } from './sprites';

const DEG = Math.PI / 180;
const unit = (channel: number): number => channel / 255;
/** Clarity greys, darkest and lightest, 0..1. */
const FLAT_LOW = luminance(FLAT_PALETTE.mid);
const FLAT_HIGH = luminance(FLAT_PALETTE.panel);

/** Per-frame lighting state shared by the pixel shader. */
interface FrameLight {
  sunX: number;
  sunY: number;
  sunZ: number;
  zenith: number;
  horizon: number;
  fog: number;
  /** Horizon and fog colours, 0..1 per channel, for rim and fog blends. */
  horizonR: number;
  horizonG: number;
  horizonB: number;
  fogR: number;
  fogG: number;
  fogB: number;
  /** Gloss at the eye: tints sky and fog toward Clarity's flat sky. */
  skyGloss: number;
  /** Hemisphere ambient, 0..1 per channel, already scaled by the ambient strength. */
  skyR: number;
  skyG: number;
  skyB: number;
  groundR: number;
  groundG: number;
  groundB: number;
}

/**
 * Software first-person renderer. Draws a Scene into a 0xrrggbb pixel
 * buffer with a z-buffer: opaque faces, deferred shading with the gloss
 * field, flat outlines, blended glass and water, sprites, then speed lines
 * and the strike vignette. Pure: no terminal code, so it runs in tests.
 */
export class SoftwareRenderer {
  readonly raster = new Rasterizer();
  color = new Int32Array(0);
  /** Gloss value per pixel after shading, for the outline pass. */
  private glossBuf = new Float32Array(0);
  private scene: Scene | null = null;
  private basis: ViewBasis | null = null;
  private input: RenderInput | null = null;
  private readonly light: FrameLight = {
    sunX: 0,
    sunY: 1,
    sunZ: 0,
    zenith: 0,
    horizon: 0,
    fog: 0,
    horizonR: 0,
    horizonG: 0,
    horizonB: 0,
    fogR: 0,
    fogG: 0,
    fogB: 0,
    skyGloss: 1,
    skyR: 1,
    skyG: 1,
    skyB: 1,
    groundR: 1,
    groundG: 1,
    groundB: 1,
  };
  /** The last `ray()`: view direction through a pixel centre, forward depth 1, and its length. */
  private rayX = 0;
  private rayY = 0;
  private rayZ = -1;
  private rayLength = 1;
  /** Translucent faces this frame and their squared eye distance, reused across frames. */
  private readonly blendOrder: SceneFace[] = [];
  private readonly blendDistance = new Map<SceneFace, number>();
  private readonly byDistance = (p: SceneFace, q: SceneFace): number => (this.blendDistance.get(q) ?? 0) - (this.blendDistance.get(p) ?? 0);
  private blendFace: SceneFace | null = null;
  private readonly blendVisitor: PixelVisitor = (index, px, py, iz) => {
    const face = this.blendFace;
    if (!face) return;
    const over = this.shadeFace(face, px, py, iz, -1);
    this.color[index] = mix(this.color[index] ?? 0, over, MATERIAL_LOOKS[face.material].opacity);
  };

  setScene(scene: Scene): void {
    this.scene = scene;
  }

  get width(): number {
    return this.raster.width;
  }

  get height(): number {
    return this.raster.height;
  }

  /** Render a frame at `width` x `height` pixels. Returns the colour buffer (row-major). */
  render(input: RenderInput, width: number, height: number): Int32Array {
    this.resize(width, height);
    const scene = this.scene;
    const basis = viewBasis(input.camera, width, height);
    this.basis = basis;
    this.input = input;
    this.prepareLight(scene, input);
    this.raster.clear();
    if (scene) {
      this.drawOpaque(scene, basis);
      this.shadeAll(scene);
      this.outline(scene);
      this.drawBlended(scene, basis);
      drawSprites(this.color, this.raster.depth, width, height, basis, input.sprites, input.time);
    } else {
      this.shadeAll(null);
    }
    if (!input.reducedMotion) this.speedLines(input.speedFactor, input.time);
    this.strikeVignette(input.strikes);
    return this.color;
  }

  private resize(width: number, height: number): void {
    this.raster.resize(width, height);
    if (this.color.length !== width * height) {
      this.color = new Int32Array(width * height);
      this.glossBuf = new Float32Array(width * height);
    }
  }

  private prepareLight(scene: Scene | null, input: RenderInput): void {
    const preset = SKY_PRESETS[scene?.sky ?? 'noon-bay'];
    const el = preset.sunElevation * DEG;
    const az = preset.sunAzimuth * DEG;
    const l = this.light;
    l.sunX = -Math.sin(az) * Math.cos(el);
    l.sunY = Math.sin(el);
    l.sunZ = -Math.cos(az) * Math.cos(el);
    l.skyGloss = smoothstep(C.glossBlend.from, C.glossBlend.to, input.gloss.sample(input.camera.x, input.camera.z));
    l.zenith = mix(FLAT_PALETTE.sky, preset.skyZenith, l.skyGloss);
    l.horizon = mix(FLAT_PALETTE.sky, preset.skyHorizon, l.skyGloss);
    l.fog = mix(FLAT_PALETTE.sky, preset.fogColor, l.skyGloss);
    l.horizonR = unit(red(l.horizon));
    l.horizonG = unit(green(l.horizon));
    l.horizonB = unit(blue(l.horizon));
    l.fogR = unit(red(l.fog));
    l.fogG = unit(green(l.fog));
    l.fogB = unit(blue(l.fog));
    const sky = mix(0xffffff, preset.hemiSkyColor, C.hemiTint);
    const ground = mix(0xffffff, preset.hemiGroundColor, C.hemiTint);
    l.skyR = unit(red(sky)) * C.ambient;
    l.skyG = unit(green(sky)) * C.ambient;
    l.skyB = unit(blue(sky)) * C.ambient;
    l.groundR = unit(red(ground)) * C.ambient * C.groundAmbient;
    l.groundG = unit(green(ground)) * C.ambient * C.groundAmbient;
    l.groundB = unit(blue(ground)) * C.ambient * C.groundAmbient;
  }

  private drawOpaque(scene: Scene, b: ViewBasis): void {
    scene.opaque.forEach((face, id) => {
      if (!this.facesEye(face, b)) return;
      if (!sphereVisible(b, face.cx, face.cy, face.cz, face.radius, C.near, C.far)) return;
      this.raster.drawFace(b, face, id, C.near);
    });
  }

  private facesEye(face: SceneFace, b: ViewBasis): boolean {
    const v = face.verts;
    return (b.ex - (v[0] ?? 0)) * face.nx + (b.ey - (v[1] ?? 0)) * face.ny + (b.ez - (v[2] ?? 0)) * face.nz > 0;
  }

  private shadeAll(scene: Scene | null): void {
    const { width, height, depth, faceId } = this.raster;
    for (let py = 0, index = 0; py < height; py++) {
      for (let px = 0; px < width; px++, index++) {
        const id = faceId[index] ?? -1;
        const face = id >= 0 ? scene?.opaque[id] : undefined;
        if (face) this.color[index] = this.shadeFace(face, px, py, depth[index] ?? 1, index);
        else {
          this.color[index] = this.sky(px, py);
          this.glossBuf[index] = 1;
        }
      }
    }
  }

  /** The view ray through a pixel centre, with forward depth 1, into rayX/Y/Z and rayLength. No allocation: it runs per pixel. */
  private ray(b: ViewBasis, px: number, py: number): void {
    const a = (px + 0.5 - b.halfWidth) / b.focal;
    const v = (b.halfHeight - py - 0.5) / b.focal;
    const x = b.fx + b.rx * a + b.ux * v;
    const y = b.fy + b.ry * a + b.uy * v;
    const z = b.fz + b.rz * a + b.uz * v;
    this.rayX = x;
    this.rayY = y;
    this.rayZ = z;
    this.rayLength = Math.sqrt(x * x + y * y + z * z);
  }

  private sky(px: number, py: number): number {
    const b = this.basis;
    if (!b) return 0;
    this.ray(b, px, py);
    const rx = this.rayX;
    const ry = this.rayY;
    const rz = this.rayZ;
    const len = this.rayLength;
    const dy = ry / len;
    const l = this.light;
    if (dy < 0) return mix(l.horizon, mix(l.horizon, 0, 1 - C.groundSkyShade), Math.min(1, -dy * 4));
    let color = mix(l.horizon, l.zenith, Math.sqrt(dy));
    const sun = (rx * l.sunX + ry * l.sunY + rz * l.sunZ) / len;
    if (sun > C.sunDisc) return mix(color, 0xffffff, l.skyGloss);
    if (sun > C.sunGlow) color = mix(color, 0xffffff, ((sun - C.sunGlow) / (1 - C.sunGlow)) * C.sunGlowStrength * l.skyGloss);
    return color;
  }

  /** Colour of a face at a pixel. `index` >= 0 also records the gloss value there. */
  private shadeFace(face: SceneFace, px: number, py: number, iz: number, index: number): number {
    const b = this.basis;
    const input = this.input;
    if (!b || !input) return 0;
    const l = this.light;
    this.ray(b, px, py);
    const rx = this.rayX;
    const ry = this.rayY;
    const rz = this.rayZ;
    const depth = 1 / iz;
    const wx = b.ex + rx * depth;
    const wy = b.ey + ry * depth;
    const wz = b.ez + rz * depth;
    const rl = this.rayLength;
    const distance = depth * rl;
    const gloss = input.gloss.sample(wx, wz);
    if (index >= 0) this.glossBuf[index] = gloss;
    const gs = smoothstep(C.glossBlend.from, C.glossBlend.to, gloss);
    const ndl = Math.max(0, face.nx * l.sunX + face.ny * l.sunY + face.nz * l.sunZ);

    let r: number;
    let g: number;
    let bl: number;
    // Clarity: greyscale by the material's brightness, two light steps, no specular.
    const bright = Math.min(1, face.r * 0.299 + face.g * 0.587 + face.b * 0.114 + C.flatBrightnessBias);
    const grey = FLAT_LOW + (FLAT_HIGH - FLAT_LOW) * bright;
    const flat = grey * (ndl > C.flatLitStep || face.ny > C.flatLitStep ? 1 : C.flatShadow);
    if (gs <= 0) {
      r = flat;
      g = flat;
      bl = flat;
    } else {
      const look = MATERIAL_LOOKS[face.material];
      const size = C.checkerSize;
      // Checker on the two axes along the face; the axis along the normal is noise.
      const ax = Math.abs(face.nx);
      const ay = Math.abs(face.ny);
      const az = Math.abs(face.nz);
      const cellX = ax >= ay && ax >= az ? 0 : Math.floor(wx / size);
      const cellY = ay >= ax && ay >= az ? 0 : Math.floor(wy / size);
      const cellZ = az > ax && az > ay ? 0 : Math.floor(wz / size);
      const parity = (cellX + cellY + cellZ) & 1;
      const contrast = C.checkerContrast * (1 - smoothstep(C.checkerFadeStart, C.checkerFadeEnd, distance));
      const check = parity ? 1 - contrast : 1 + contrast;
      // Hemisphere ambient: sky tint on faces that look up, ground tint on faces that look down.
      const up = face.ny * 0.5 + 0.5;
      const ar = l.groundR + (l.skyR - l.groundR) * up;
      const ag = l.groundG + (l.skyG - l.groundG) * up;
      const ab = l.groundB + (l.skyB - l.groundB) * up;
      const sun = C.diffuse * ndl;
      r = face.r * (ar + sun) * check;
      g = face.g * (ag + sun) * check;
      bl = face.b * (ab + sun) * check;
      const span = face.yMax - face.yMin;
      if (span > 1) {
        const lift = ((wy - face.yMin) / span) * C.gradientLift;
        r += (1 - r) * lift;
        g += (1 - g) * lift;
        bl += (1 - bl) * lift;
      }
      // View vector toward the eye, half vector to the sun, Blinn specular. Skipped for matte materials.
      if (look.spec > 0 || look.rim > 0) {
        const inverseLength = 1 / rl;
        const vx = -rx * inverseLength;
        const vy = -ry * inverseLength;
        const vz = -rz * inverseLength;
        let spec = 0;
        if (look.spec > 0) {
          const hx = vx + l.sunX;
          const hy = vy + l.sunY;
          const hz = vz + l.sunZ;
          const hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1;
          const nh = (face.nx * hx + face.ny * hy + face.nz * hz) / hl;
          if (nh > 0) spec = Math.pow(nh, look.shininess) * look.spec;
        }
        const rim = look.rim > 0 ? Math.pow(1 - Math.abs(face.nx * vx + face.ny * vy + face.nz * vz), C.rimPower) * look.rim : 0;
        r = r + (l.horizonR - r) * rim + spec;
        g = g + (l.horizonG - g) * rim + spec;
        bl = bl + (l.horizonB - bl) * rim + spec;
      }
      if (gs < 1) {
        r = flat + (r - flat) * gs;
        g = flat + (g - flat) * gs;
        bl = flat + (bl - flat) * gs;
      }
    }
    const fog = smoothstep(C.fogStart, C.fogEnd, distance);
    if (fog > 0) {
      r += (l.fogR - r) * fog;
      g += (l.fogG - g) * fog;
      bl += (l.fogB - bl) * fog;
    }
    return packUnit(r, g, bl);
  }

  /** Clarity outlines: dark lines on polygon edges where the field is flat. */
  private outline(scene: Scene): void {
    const { width, height, depth, faceId } = this.raster;
    const color = this.color;
    for (let py = 0, index = 0; py < height; py++) {
      for (let px = 0; px < width; px++, index++) {
        const gloss = this.glossBuf[index] ?? 1;
        if (gloss >= C.outlineBelow) continue;
        const id = faceId[index] ?? -1;
        if (id < 0) continue;
        const here = depth[index] ?? 0;
        const edge =
          (px + 1 < width && this.isEdge(scene, id, here, index + 1)) ||
          (px > 0 && this.isEdge(scene, id, here, index - 1)) ||
          (py + 1 < height && this.isEdge(scene, id, here, index + width)) ||
          (py > 0 && this.isEdge(scene, id, here, index - width));
        if (edge) color[index] = mix(color[index] ?? 0, FLAT_PALETTE.outline, 1 - gloss / C.outlineBelow);
      }
    }
  }

  /** A neighbour on another face that is either at another depth or turned another way. */
  private isEdge(scene: Scene, id: number, here: number, other: number): boolean {
    const otherId = this.raster.faceId[other] ?? -1;
    if (otherId === id) return false;
    if (otherId < 0) return true;
    const there = this.raster.depth[other] ?? 0;
    // Only the nearer side draws the line, so it stays one pixel wide.
    if (here < there) return false;
    if (here > there * C.outlineDepthRatio) return true;
    const a = scene.opaque[id];
    const c = scene.opaque[otherId];
    if (!a || !c) return true;
    return a.nx * c.nx + a.ny * c.ny + a.nz * c.nz < 0.99;
  }

  private drawBlended(scene: Scene, b: ViewBasis): void {
    const order = this.blendOrder;
    const distance = this.blendDistance;
    order.length = 0;
    distance.clear();
    for (const face of scene.translucent) {
      if (!this.facesEye(face, b) || !sphereVisible(b, face.cx, face.cy, face.cz, face.radius, C.near, C.far)) continue;
      const dx = face.cx - b.ex;
      const dy = face.cy - b.ey;
      const dz = face.cz - b.ez;
      distance.set(face, dx * dx + dy * dy + dz * dz);
      order.push(face);
    }
    order.sort(this.byDistance);
    for (const face of order) {
      this.blendFace = face;
      this.raster.drawFace(b, face, -1, C.near, this.blendVisitor);
    }
    this.blendFace = null;
  }

  private speedLines(speedFactor: number, time: number): void {
    const S = MOTION_CONFIG.speedLines;
    if (speedFactor <= S.threshold) return;
    const strength = (speedFactor - S.threshold) / (1 - S.threshold);
    const { width, height } = this.raster;
    const cx = width / 2;
    const cy = height / 2;
    const reach = Math.hypot(cx, cy);
    for (let i = 0; i < S.count; i++) {
      const angle = hash(i, 1) * Math.PI * 2;
      const phase = (hash(i, 2) + time * S.speed * (0.6 + 0.4 * hash(i, 3))) % 1;
      const r0 = (S.innerRadius + phase * (1 - S.innerRadius)) * reach;
      const r1 = r0 + S.length * strength * reach;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const opacity = S.maxOpacity * strength * Math.sin(phase * Math.PI);
      const steps = Math.ceil(r1 - r0);
      for (let s = 0; s <= steps; s++) {
        const r = r0 + s;
        const x = Math.floor(cx + dx * r);
        const y = Math.floor(cy + dy * r);
        if (x < 0 || y < 0 || x >= width || y >= height) break;
        const index = y * width + x;
        this.color[index] = mix(this.color[index] ?? 0, S.color, opacity);
      }
    }
  }

  private strikeVignette(strikes: number): void {
    const edge = MOTION_CONFIG.strikeEdge[strikes] ?? 0;
    if (edge <= 0) return;
    const { width, height } = this.raster;
    const hw = width / 2;
    const hh = height / 2;
    for (let py = 0, index = 0; py < height; py++) {
      const dy = Math.min(py, height - 1 - py) / hh;
      for (let px = 0; px < width; px++, index++) {
        const d = Math.min(dy, Math.min(px, width - 1 - px) / hw);
        if (d >= edge) continue;
        const c = this.color[index] ?? 0;
        const grey = Math.round(luminance(c) * 255);
        this.color[index] = mix(c, (grey << 16) | (grey << 8) | grey, 1 - d / edge);
      }
    }
  }

  /** Pixel position and depth of a world point in the last frame, or null when it is behind the camera or past `maxDepth`. */
  projectPoint(x: number, y: number, z: number, maxDepth: number): { px: number; py: number; depth: number } | null {
    if (!this.basis) return null;
    const [vx, vy, vz] = toView(this.basis, x, y, z);
    if (vz <= C.near || vz > maxDepth) return null;
    const [px, py] = project(this.basis, vx, vy, vz);
    return { px, py, depth: vz };
  }

  /** Camera-space depth of a world point, for tests and sprite sorting. */
  depthOf(x: number, y: number, z: number): number {
    return this.basis ? toView(this.basis, x, y, z)[2] : 0;
  }
}

/** Stable 0..1 hash of two integers. */
export function hash(a: number, b: number): number {
  let value = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}
