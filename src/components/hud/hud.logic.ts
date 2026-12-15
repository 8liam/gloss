import { GLOSS_LEVELS } from './hud.config';
import type { GlossLevel } from './hud.types';

export function glossLevel(meter: number): GlossLevel {
  if (meter <= GLOSS_LEVELS.flat) return 'flat';
  if (meter < GLOSS_LEVELS.low) return 'low';
  if (meter >= GLOSS_LEVELS.full) return 'full';
  return 'ok';
}

/** Rounded speed for the readout. Tiny drift reads as zero. */
export function speedReadout(speed: number): string {
  return String(Math.max(0, Math.round(speed)));
}
