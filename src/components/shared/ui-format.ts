/** Pure helpers shared by UI components. No DOM: unit-tested in Node. */

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 83.456 -> "1:23.45". Negative values are shown as zero. */
export function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const rest = safe - minutes * 60;
  const whole = Math.floor(rest);
  const hundredths = Math.floor((rest - whole) * 100);
  return `${minutes}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

/** Signed delta against par, e.g. "-1.20" (ahead) or "+0.35" (behind). */
export function formatParDelta(seconds: number, parSeconds: number): string {
  const delta = seconds - parSeconds;
  const sign = delta > 0 ? '+' : delta < 0 ? '-' : '±';
  return `${sign}${Math.abs(delta).toFixed(2)}`;
}

const KEY_NAMES: Readonly<Record<string, string>> = {
  Space: 'Space',
  Escape: 'Esc',
  ControlLeft: 'Left Ctrl',
  ControlRight: 'Right Ctrl',
  ShiftLeft: 'Left Shift',
  ShiftRight: 'Right Shift',
  AltLeft: 'Left Alt',
  AltRight: 'Right Alt',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  Enter: 'Enter',
  Tab: 'Tab',
  Backspace: 'Backspace',
};

/** KeyboardEvent.code -> short readable label: "KeyW" -> "W", "Digit1" -> "1". */
export function keyLabel(code: string): string {
  const named = KEY_NAMES[code];
  if (named) return named;
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad/.test(code)) return `Num ${code.slice(6)}`;
  return code;
}

/** Pick the line for the nth time something happens; the last line repeats. */
export function escalatingLine<T>(lines: readonly T[], count: number, fallback: T): T {
  if (lines.length === 0) return fallback;
  return lines[clamp(Math.floor(count), 0, lines.length - 1)] ?? fallback;
}

/** How many characters of `text` a typewriter shows after `elapsedMs`. */
export function typewriterCount(text: string, elapsedMs: number, charsPerSecond: number): number {
  if (charsPerSecond <= 0) return text.length;
  return clamp(Math.floor((Math.max(0, elapsedMs) * charsPerSecond) / 1000), 0, text.length);
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = Number.parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG 2 contrast ratio between two opaque colours. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Composite `top` at `alpha` over opaque `bottom`, returned as hex. */
export function blendHex(top: string, alpha: number, bottom: string): string {
  const t = parseHex(top);
  const b = parseHex(bottom);
  const mix = t.map((value, i) => Math.round(value * alpha + (b[i] ?? 0) * (1 - alpha)));
  return `#${mix.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

/** Stable small hash for picking procedural variants by id. */
export function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
