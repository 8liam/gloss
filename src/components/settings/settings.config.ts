import {
  FOV_MAX,
  FOV_MIN,
  RENDER_SCALE_MAX,
  RENDER_SCALE_MIN,
  SENSITIVITY_MAX,
  SENSITIVITY_MIN,
  type ActionId,
  type AudioBus,
  type GraphicsSettings,
} from '../../lib/contracts';
import type { SettingsTabId, SliderSpec } from './settings.types';

const pct = (v: number): string => `${Math.round(v * 100)}%`;

export const SETTINGS_TITLE = 'Settings';

export const SETTINGS_TABS = [
  { id: 'graphics', label: 'Graphics' },
  { id: 'controls', label: 'Controls' },
  { id: 'audio', label: 'Audio' },
  { id: 'accessibility', label: 'Accessibility' },
  { id: 'physics', label: 'Physics' },
] as const satisfies readonly { id: SettingsTabId; label: string }[];

export const PRESET_LABELS = { potato: 'Potato', low: 'Low', medium: 'Medium', high: 'High' } as const;

type GraphicsToggleKey = 'bloom' | 'ambientOcclusion' | 'reflections' | 'volumetricClouds' | 'caustics' | 'shadows';

/** What each preset switches. Toggles can still be changed one by one afterwards. */
export const GRAPHICS_PRESET_VALUES = {
  potato: { renderScale: 0.5, antialias: 'none', bloom: false, ambientOcclusion: false, reflections: false, volumetricClouds: false, caustics: false, shadows: false },
  low: { renderScale: 0.75, antialias: 'fxaa', bloom: true, ambientOcclusion: false, reflections: false, volumetricClouds: false, caustics: false, shadows: true },
  medium: { renderScale: 1, antialias: 'smaa', bloom: true, ambientOcclusion: true, reflections: true, volumetricClouds: false, caustics: true, shadows: true },
  high: { renderScale: 1, antialias: 'smaa', bloom: true, ambientOcclusion: true, reflections: true, volumetricClouds: true, caustics: true, shadows: true },
} as const satisfies Record<GraphicsSettings['preset'], Partial<GraphicsSettings>>;

export const GRAPHICS_TOGGLES = [
  { key: 'bloom', label: 'Bloom' },
  { key: 'ambientOcclusion', label: 'Ambient occlusion' },
  { key: 'reflections', label: 'Reflections' },
  { key: 'volumetricClouds', label: 'Volumetric clouds' },
  { key: 'caustics', label: 'Caustics' },
  { key: 'shadows', label: 'Shadows' },
] as const satisfies readonly { key: GraphicsToggleKey; label: string }[];

export const ANTIALIAS_LABELS = { none: 'Off', fxaa: 'FXAA', smaa: 'SMAA', taa: 'TAA' } as const;

export const GRAPHICS_SLIDERS = {
  renderScale: { label: 'Render scale', min: RENDER_SCALE_MIN, max: RENDER_SCALE_MAX, step: 0.05, format: (v: number) => `${v.toFixed(2)}x` },
  fov: { label: 'Field of view', min: FOV_MIN, max: FOV_MAX, step: 1, format: (v: number) => `${Math.round(v)}°` },
  lensFlare: { label: 'Lens flare', min: 0, max: 1, step: 0.05, format: pct },
} as const satisfies Record<string, SliderSpec & { label: string }>;

export const SENSITIVITY_SLIDER = {
  label: 'Mouse sensitivity',
  min: SENSITIVITY_MIN,
  max: SENSITIVITY_MAX,
  step: 0.05,
  format: (v: number) => v.toFixed(2),
} as const satisfies SliderSpec & { label: string };

export const AUDIO_SLIDERS = [
  { key: 'master', label: 'Master' },
  { key: 'music', label: 'Music' },
  { key: 'sfx', label: 'Effects' },
  { key: 'ui', label: 'Interface' },
  { key: 'ambience', label: 'Ambience' },
] as const satisfies readonly { key: AudioBus; label: string }[];

export const VOLUME_SLIDER = { min: 0, max: 1, step: 0.05, format: pct } as const satisfies SliderSpec;

export const ACTION_LABELS = {
  forward: 'Move forward',
  back: 'Move back',
  left: 'Strafe left',
  right: 'Strafe right',
  jump: 'Jump',
  duck: 'Crouch',
  walk: 'Walk',
  interact: 'Interact',
  pause: 'Pause',
  respawn: 'Respawn',
  'photo-mode': 'Photo mode',
} as const satisfies Record<ActionId, string>;

export const A11Y_TOGGLES = [
  { key: 'subtitles', label: 'Subtitles', hint: 'Show every spoken line.' },
  { key: 'reduceBloom', label: 'Reduce bloom', hint: 'Softer glow on bright surfaces.' },
  { key: 'motionEffects', label: 'Motion effects', hint: 'Off removes camera dip, FOV kick, speed lines and UI motion.' },
  { key: 'photosensitive', label: 'Photosensitive mode', hint: 'Removes flashes and fast strobing.' },
] as const;

export const COLOURBLIND_LABELS = { off: 'Off', deuteranopia: 'Deuteranopia', protanopia: 'Protanopia', tritanopia: 'Tritanopia' } as const;

export const SETTINGS_LABELS = {
  preset: 'Quality preset',
  antialias: 'Anti-aliasing',
  invertY: 'Invert Y axis',
  keybinds: 'Keys',
  capturing: 'Press a key',
  captureHint: 'Esc cancels',
  resetKeys: 'Reset keys',
  resetSection: 'Reset to defaults',
  colourblind: 'Colourblind mode',
  physicsNote: 'Physics is part of the game, not a setting. These values are locked so every run is fair.',
  locked: 'Locked',
  swappedWith: 'Swapped with',
  on: 'On',
  off: 'Off',
  done: 'Done',
} as const;

/** Key code that cancels a keybind capture. */
export const CAPTURE_CANCEL_CODE = 'Escape';

/** Codes that never bind: modifiers on their own, and Tab so keyboard users can leave. Capture keeps waiting. */
export const CAPTURE_IGNORED_CODES = [
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
  'OSLeft',
  'OSRight',
  'CapsLock',
  'Fn',
  'Tab',
] as const;

/** Id of the physics-locked note, which each locked row points at with aria-describedby. */
export const PHYSICS_NOTE_ID = 'settings-physics-note';

export const LOCK_SVG = `<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="7" width="10" height="7" rx="2" fill="currentColor"/></svg>`;
