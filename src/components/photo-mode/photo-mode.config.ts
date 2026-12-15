import type { PhotoState } from './photo-mode.types';

/** The flare slider goes to 11. */
export const PHOTO_FLARE_MAX = 11;
export const PHOTO_FLARE_LOUD = 10;
/** Highest flare when photosensitive mode is on: no blown-out flashes. */
export const PHOTO_FLARE_SAFE_MAX = 3;
export const PHOTO_EXPOSURE = { min: -3, max: 3, step: 0.1 } as const;

export const PHOTO_DEFAULTS: PhotoState = { lensFlare: 1, exposure: 0, hideHud: true };

export const PHOTO_STRINGS = {
  title: 'Photo mode',
  lensFlare: 'Lens flare',
  exposure: 'Exposure',
  hideHud: 'Hide HUD',
  capture: 'Capture',
  exit: 'Back',
  eleven: 'This one goes to 11.',
  stops: 'EV',
} as const;
