import { z } from 'zod';
import { ACTION_IDS, DEFAULT_KEYBINDS } from '../input/input.config';
import {
  ANTIALIAS_MODES,
  COLOURBLIND_MODES,
  FOV_DEFAULT,
  FOV_MAX,
  FOV_MIN,
  GRAPHICS_PRESETS,
  RENDER_SCALE_MAX,
  RENDER_SCALE_MIN,
  SENSITIVITY_DEFAULT,
  SENSITIVITY_MAX,
  SENSITIVITY_MIN,
  SETTINGS_FORMAT_VERSION,
} from './settings.config';

/**
 * Player settings. Physics is deliberately absent: it lives in
 * movement.config.ts and is shown read-only.
 */
const volume = z.number().min(0).max(1);

export const GraphicsSettingsSchema = z.object({
  preset: z.enum(GRAPHICS_PRESETS).default('high'),
  renderScale: z.number().min(RENDER_SCALE_MIN).max(RENDER_SCALE_MAX).default(1),
  fov: z.number().min(FOV_MIN).max(FOV_MAX).default(FOV_DEFAULT),
  antialias: z.enum(ANTIALIAS_MODES).default('smaa'),
  bloom: z.boolean().default(true),
  ambientOcclusion: z.boolean().default(true),
  reflections: z.boolean().default(true),
  volumetricClouds: z.boolean().default(true),
  caustics: z.boolean().default(true),
  shadows: z.boolean().default(true),
  /** 0 = off. 1 = default. */
  lensFlare: z.number().min(0).max(1).default(1),
  /** Debug builds only: frame-time graph. */
  showFrameGraph: z.boolean().default(false),
});

export const InputSettingsSchema = z.object({
  sensitivity: z.number().min(SENSITIVITY_MIN).max(SENSITIVITY_MAX).default(SENSITIVITY_DEFAULT),
  invertY: z.boolean().default(false),
  keybinds: z.record(z.enum(ACTION_IDS), z.string()).default({ ...DEFAULT_KEYBINDS }),
});

export const AudioSettingsSchema = z.object({
  master: volume.default(0.8),
  music: volume.default(0.7),
  sfx: volume.default(0.8),
  ui: volume.default(0.7),
  ambience: volume.default(0.7),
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
  graphics: GraphicsSettingsSchema.default(GraphicsSettingsSchema.parse({})),
  input: InputSettingsSchema.default(InputSettingsSchema.parse({})),
  audio: AudioSettingsSchema.default(AudioSettingsSchema.parse({})),
  accessibility: AccessibilitySettingsSchema.default(AccessibilitySettingsSchema.parse({})),
});

export type GameSettings = z.output<typeof SettingsSchema>;
export type GraphicsSettings = z.output<typeof GraphicsSettingsSchema>;
export type AudioSettings = z.output<typeof AudioSettingsSchema>;
export type AudioBus = keyof AudioSettings;

export function createDefaultSettings(): GameSettings {
  return SettingsSchema.parse({ formatVersion: SETTINGS_FORMAT_VERSION });
}
