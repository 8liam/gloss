import { z } from 'zod';
import { TERMINAL_PREFS_DEFAULTS as D, TERMINAL_PREFS_FORMAT_VERSION, TURN_RATE } from './persistence.config';

/**
 * Terminal-only preferences. Field of view, render scale, invert pitch and
 * reduced motion live in the shared GameSettings instead. Each field falls
 * back to its default when invalid, so one bad value never wipes the file.
 */
export const TerminalPrefsSchema = z.object({
  formatVersion: z.literal(TERMINAL_PREFS_FORMAT_VERSION).catch(TERMINAL_PREFS_FORMAT_VERSION),
  turnRate: z.number().min(TURN_RATE.min).max(TURN_RATE.max).default(D.turnRate).catch(D.turnRate),
  pitchRateScale: z.number().min(0.1).max(2).default(D.pitchRateScale).catch(D.pitchRateScale),
  mouseSteer: z.boolean().default(D.mouseSteer).catch(D.mouseSteer),
  bell: z.boolean().default(D.bell).catch(D.bell),
});

export type TerminalPrefs = z.output<typeof TerminalPrefsSchema>;

export function parseTerminalPrefs(raw: unknown): TerminalPrefs {
  const result = TerminalPrefsSchema.safeParse(raw ?? {});
  return result.success ? result.data : TerminalPrefsSchema.parse({});
}

/** Stored ghosts: route id to the compact `serializeGhost` string. */
export const StoredGhostsSchema = z.record(z.string(), z.string()).catch({});
