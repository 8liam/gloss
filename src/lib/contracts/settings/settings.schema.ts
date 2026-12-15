import { z } from 'zod';
import { ACTION_IDS, DEFAULT_KEYBINDS } from '../input/input.config';
import {
  ANTIALIAS_MODES,
  COLOURBLIND_MODES,
  FOV_MAX,
  FOV_MIN,
  GRAPHICS_PRESETS,
  RENDER_SCALE_MAX,
  RENDER_SCALE_MIN,
  SENSITIVITY_MAX,
  SENSITIVITY_MIN,
  SETTINGS_DEFAULTS,
  SETTINGS_FORMAT_VERSION,
} from './settings.config';

/**
 * Player settings. Physics is deliberately absent: it lives in
 * movement.config.ts and is shown read-only.
 *
 * Recovery policy: every section falls back to its defaults when invalid
 * (`.catch`), so one bad value never wipes the whole file.
 */
const volume = z.number().min(0).max(1);
const D = SETTINGS_DEFAULTS;

export const GraphicsSettingsSchema = z.object({
  preset: z.enum(GRAPHICS_PRESETS).default(D.graphics.preset),
  renderScale: z.number().min(RENDER_SCALE_MIN).max(RENDER_SCALE_MAX).default(D.graphics.renderScale),
  fov: z.number().min(FOV_MIN).max(FOV_MAX).default(D.graphics.fov),
  antialias: z.enum(ANTIALIAS_MODES).default(D.graphics.antialias),
  bloom: z.boolean().default(true),
  ambientOcclusion: z.boolean().default(true),
  reflections: z.boolean().default(true),
  volumetricClouds: z.boolean().default(true),
  caustics: z.boolean().default(true),
  shadows: z.boolean().default(true),
  /** 0 = off, 1 = default. */
  lensFlare: z.number().min(0).max(1).default(D.graphics.lensFlare),
  /** Debug builds only: frame-time graph. */
  showFrameGraph: z.boolean().default(false),
});

/** Partial keybinds are merged over the defaults, so new actions never break old files. */
const KeybindsSchema = z
  .partialRecord(z.enum(ACTION_IDS), z.string())
  .default({})
  .transform((binds) => ({ ...DEFAULT_KEYBINDS, ...binds }));

export const InputSettingsSchema = z.object({
  sensitivity: z.number().min(SENSITIVITY_MIN).max(SENSITIVITY_MAX).default(D.input.sensitivity),
  invertY: z.boolean().default(false),
  keybinds: KeybindsSchema,
});

export const AudioSettingsSchema = z.object({
  master: volume.default(D.audio.master),
  music: volume.default(D.audio.music),
  sfx: volume.default(D.audio.sfx),
  ui: volume.default(D.audio.ui),
  ambience: volume.default(D.audio.ambience),
});

export const AccessibilitySettingsSchema = z.object({
  subtitles: z.boolean().default(true),
  reduceBloom: z.boolean().default(false),
  /** Off disables camera dip, FOV kick, speed lines and chromatic aberration. */
  motionEffects: z.boolean().default(true),
  /** Removes flashes and fast strobing. */
  photosensitive: z.boolean().default(false),
  colourblind: z.enum(COLOURBLIND_MODES).default('off'),
});

export const SettingsSchema = z.object({
  formatVersion: z.literal(SETTINGS_FORMAT_VERSION),
  graphics: GraphicsSettingsSchema.prefault({}).catch(() => GraphicsSettingsSchema.parse({})),
  input: InputSettingsSchema.prefault({}).catch(() => InputSettingsSchema.parse({})),
  audio: AudioSettingsSchema.prefault({}).catch(() => AudioSettingsSchema.parse({})),
  accessibility: AccessibilitySettingsSchema.prefault({}).catch(() => AccessibilitySettingsSchema.parse({})),
});

export type GameSettings = z.output<typeof SettingsSchema>;
export type GameSettingsInput = z.input<typeof SettingsSchema>;
export type GraphicsSettings = z.output<typeof GraphicsSettingsSchema>;
export type AudioSettings = z.output<typeof AudioSettingsSchema>;
export type AudioBus = keyof AudioSettings;

export function createDefaultSettings(): GameSettings {
  return SettingsSchema.parse({ formatVersion: SETTINGS_FORMAT_VERSION });
}

/** Parse untrusted stored settings. Unknown versions or garbage fall back to defaults. */
export function parseSettings(raw: unknown): GameSettings {
  const result = SettingsSchema.safeParse(raw);
  return result.success ? result.data : createDefaultSettings();
}
