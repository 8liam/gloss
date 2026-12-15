export const SETTINGS_FORMAT_VERSION = 1;
export const SETTINGS_STORAGE_KEY = 'gloss.settings.v1';

export const GRAPHICS_PRESETS = ['potato', 'low', 'medium', 'high'] as const;
export const ANTIALIAS_MODES = ['none', 'fxaa', 'smaa', 'taa'] as const;
export const COLOURBLIND_MODES = ['off', 'deuteranopia', 'protanopia', 'tritanopia'] as const;

export const FOV_MIN = 70;
export const FOV_MAX = 120;
export const RENDER_SCALE_MIN = 0.5;
export const RENDER_SCALE_MAX = 2;
export const SENSITIVITY_MIN = 0.1;
export const SENSITIVITY_MAX = 10;

export const SETTINGS_DEFAULTS = {
  graphics: {
    preset: 'high',
    renderScale: 1,
    fov: 95,
    antialias: 'smaa',
    lensFlare: 1,
  },
  input: { sensitivity: 1.5 },
  audio: { master: 0.8, music: 0.7, sfx: 0.8, ui: 0.7, ambience: 0.7 },
} as const;
