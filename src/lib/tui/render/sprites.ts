import { project, toView } from './camera';
import { mix } from './color';
import { AERO_PALETTE as A, CHARACTER_COLORS, FLAT_PALETTE as F, GHOST_OPACITY, RENDER_CONFIG, SPRITE_MAX_DISTANCE, SPRITE_SIZES } from './render.config';
import type { SceneSprite, ViewBasis } from './render.types';

/** No pixel: the shape is transparent here. */
const CLEAR = -1;

/**
 * A sprite's colour at a point of its box: `x` from -1 (left) to 1, `y` from
 * 0 (bottom) to 1 (top). `px` is one pixel in the same x units, for outlines.
 */
type Shape = (sprite: SceneSprite, x: number, y: number, px: number, time: number) => number;

function figure(body: number, x: number, y: number): number {
  const headY = 0.84;
  const head = Math.hypot(x / 0.72, (y - headY) / 0.16);
  if (head <= 1) return mix(mix(body, A.white, 0.45), A.white, x < -0.2 && y > headY ? 0.4 : 0);
  if (y < 0.68) {
    const waist = 0.6 + 0.4 * Math.sin((y / 0.68) * Math.PI * 0.5 + 0.6);
    if (Math.abs(x) <= waist) return mix(body, A.white, x < -0.3 ? 0.3 : 0);
  }
  return CLEAR;
}

const SHAPES: Record<SceneSprite['kind'], Shape> = {
  npc: (s, x, y) => figure(CHARACTER_COLORS[s.character ?? 'citizen'], x, y),
  ghost: (_s, x, y) => figure(A.morpho, x, y),
  flattener: (s, x, y, px) => {
    // A polite square drone: flat grey, outlined, one eye.
    const border = px * 2;
    if (Math.abs(x) > 1 - border || y < border || y > 1 - border) return F.outline;
    if (Math.abs(x) < 0.45 && Math.abs(y - 0.55) < 0.12) return s.alert ? F.accent : F.outline;
    return F.mid;
  },
  orb: (_s, x, y) => {
    const v = (y - 0.5) * 2;
    const d = Math.hypot(x, v);
    if (d > 1) return CLEAR;
    if (Math.hypot(x + 0.35, v - 0.4) < 0.22) return A.white;
    return mix(A.glassGreenHi, A.glassGreen, d);
  },
  dropoff: (_s, x, y) => {
    const d = Math.hypot(x, (y - 0.5) * 2);
    return d <= 1 && d >= 0.6 ? A.aquaFoam : CLEAR;
  },
  fish: (_s, x, y, _px, time) => {
    const v = (y - 0.5) * 2 + Math.sin(time * 4 + x * 2) * 0.08;
    if (x < 0.55 && Math.hypot(x / 0.95 + 0.1, v / 0.7) <= 1) return x < -0.55 && v > 0.1 ? A.white : mix(A.morpho, A.aquaFoam, (v + 1) / 2);
    if (x >= 0.55 && Math.abs(v) <= (x - 0.55) * 2) return A.aquaShallow;
    return CLEAR;
  },
  gadget: (_s, x, y) => {
    const v = (y - 0.5) * 2;
    if (Math.max(Math.abs(x), Math.abs(v)) > 1 || Math.hypot(Math.max(0, Math.abs(x) - 0.6), Math.max(0, Math.abs(v) - 0.6)) > 0.4) return CLEAR;
    return v > 0.45 ? mix(A.gelBlue, A.white, 0.5) : A.gelBlue;
  },
  barrier: (_s, x, y, px) => {
    // Flat grey boards between two posts, outlined: the Flattened look, so a locked gate reads as closed.
    const post = 0.12;
    const border = px * 2;
    if (Math.abs(x) > 1 - post) return y > 1 - border ? F.outline : F.dim;
    const band = y * 4 - Math.floor(y * 4);
    if (y < 0.2) return CLEAR;
    if (band < 0.12 || y > 1 - border * 2) return F.outline;
    return F.mid;
  },
  wallpaper: (_s, x, y) => {
    if (Math.abs(x) > 0.86 || y < 0.1 || y > 0.9) return A.white;
    return mix(A.ink, A.lime, y);
  },
};

/**
 * Billboards drawn far to near with a depth test against the scene. Ghosts
 * blend; everything else is opaque.
 */
export function drawSprites(
  color: Int32Array,
  depth: Float32Array,
  width: number,
  height: number,
  b: ViewBasis,
  sprites: readonly SceneSprite[],
  time: number,
): void {
  const placed = sprites
    .map((sprite) => {
      const size = SPRITE_SIZES[sprite.kind];
      const [vx, vy, vz] = toView(b, sprite.x, sprite.y + size.lift + size.height / 2, sprite.z);
      return { sprite, size, vx, vy, vz };
    })
    .filter((p) => p.vz > RENDER_CONFIG.near && p.vz < SPRITE_MAX_DISTANCE)
    .sort((p, q) => q.vz - p.vz);
  for (const { sprite, size, vx, vy, vz } of placed) {
    const [sx, sy] = project(b, vx, vy, vz);
    const halfW = ((size.width / 2) * b.focal) / vz;
    const halfH = ((size.height / 2) * b.focal) / vz;
    if (halfW < 0.5 && halfH < 0.5) continue;
    const iz = 1 / vz;
    const shape = SHAPES[sprite.kind];
    const opacity = sprite.kind === 'ghost' ? GHOST_OPACITY : 1;
    const x0 = Math.max(0, Math.floor(sx - halfW));
    const x1 = Math.min(width - 1, Math.ceil(sx + halfW));
    const y0 = Math.max(0, Math.floor(sy - halfH));
    const y1 = Math.min(height - 1, Math.ceil(sy + halfH));
    const px = 1 / halfW;
    for (let y = y0; y <= y1; y++) {
      const v = 1 - (y + 0.5 - (sy - halfH)) / (halfH * 2);
      if (v < 0 || v > 1) continue;
      for (let x = x0; x <= x1; x++) {
        const index = y * width + x;
        if (iz <= (depth[index] ?? 0)) continue;
        const u = (x + 0.5 - sx) / halfW;
        if (u < -1 || u > 1) continue;
        const c = shape(sprite, u, v, px, time);
        if (c === CLEAR) continue;
        color[index] = opacity < 1 ? mix(color[index] ?? 0, c, opacity) : c;
      }
    }
  }
}
