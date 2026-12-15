/** Packed 0xrrggbb colour helpers. Channels are 0..255 integers or 0..1 floats as named. */

export function red(color: number): number {
  return (color >> 16) & 255;
}

export function green(color: number): number {
  return (color >> 8) & 255;
}

export function blue(color: number): number {
  return color & 255;
}

/** Pack 0..1 floats, clamped. */
export function packUnit(r: number, g: number, b: number): number {
  const to = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0);
  return (to(r) << 16) | (to(g) << 8) | to(b);
}

/** `under` mixed toward `over` by `t` (0 keeps `under`). */
export function mix(under: number, over: number, t: number): number {
  if (t <= 0) return under;
  if (t >= 1) return over;
  const r = red(under) + (red(over) - red(under)) * t;
  const g = green(under) + (green(over) - green(under)) * t;
  const b = blue(under) + (blue(over) - blue(under)) * t;
  return ((r + 0.5) << 16) | ((g + 0.5) << 8) | ((b + 0.5) | 0);
}

/** Perceived brightness 0..1. */
export function luminance(color: number): number {
  return (red(color) * 0.299 + green(color) * 0.587 + blue(color) * 0.114) / 255;
}

/** Scale every channel, clamped. */
export function scale(color: number, k: number): number {
  return packUnit((red(color) / 255) * k, (green(color) / 255) * k, (blue(color) / 255) * k);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
