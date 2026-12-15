import type { GlossFieldView } from '../../contracts';
import type { MixInput, StemGains, StemId } from '../score/score.types';
import { FLATNESS_WEIGHTS, RESTORED_PERCENT_MAX, SPEED_FULL, SPEED_REST, STEM_CURVES } from './mix.config';

export function clamp01(x: number): number {
  return Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0;
}

export function normaliseSpeed(speed: number): number {
  return clamp01((speed - SPEED_REST) / (SPEED_FULL - SPEED_REST));
}

function ramp(x: number, start: number): number {
  return start >= 1 ? 0 : clamp01((x - start) / (1 - start));
}

/** Target gain per stem. Non-decreasing in both speed and gloss. */
export function stemGains(input: MixInput): StemGains {
  const speed = normaliseSpeed(input.speed);
  const gloss = clamp01(input.gloss);
  const gain = (stem: StemId): number => {
    const c = STEM_CURVES[stem];
    const raw = c.base + c.speedWeight * ramp(speed, c.speedStart) + c.glossWeight * ramp(gloss, c.glossStart);
    return clamp01(raw) * c.level;
  };
  return { pad: gain('pad'), bells: gain('bells'), beat: gain('beat'), bass: gain('bass'), lead: gain('lead') };
}

/** Equal-power crossfade between the full mix and the flat (sine) mix. */
export function flatCrossfade(flatness: number): { readonly rich: number; readonly flat: number } {
  const f = clamp01(flatness);
  return { rich: Math.cos((f * Math.PI) / 2), flat: Math.sin((f * Math.PI) / 2) };
}

/** Gloss field value (0..1) at a Source-unit XZ position. 1 outside the field. */
export function sampleGlossField(field: GlossFieldView, x: number, z: number): number {
  const [minX, minZ] = field.boundsMin;
  const [maxX, maxZ] = field.boundsMax;
  const u = (x - minX) / (maxX - minX);
  const v = (z - minZ) / (maxZ - minZ);
  if (!(u >= 0 && u <= 1 && v >= 0 && v <= 1)) return 1;
  const res = field.resolution;
  const cx = Math.min(res - 1, Math.floor(u * res));
  const cz = Math.min(res - 1, Math.floor(v * res));
  return clamp01(field.cells[cz * res + cx] ?? 1);
}

/** 0 = fully glossy, 1 = fully flat. */
export function flatnessFrom(restoredPercent: number, localGloss: number): number {
  const restored = clamp01(restoredPercent / RESTORED_PERCENT_MAX);
  return clamp01(1 - (FLATNESS_WEIGHTS.restored * restored + FLATNESS_WEIGHTS.localGloss * clamp01(localGloss)));
}
