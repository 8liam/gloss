import type { UiSoundId as AudioUiSoundId } from '../../lib/audio';
import type { UiScreen, UiSoundId } from '../ui-root/ui-root.types';

/** Screens where the world is drawn and the HUD is up. The canvas is hidden on every other screen. */
export const WORLD_SCREENS = ['hud', 'pause', 'photo', 'settings'] as const satisfies readonly UiScreen[];

/** UI component sounds to the audio system's UI sounds. */
export const UI_TO_AUDIO_SOUND = {
  click: 'click',
  toggle: 'click',
  slide: 'hover',
  open: 'confirm',
  prompt: 'confirm',
  shutter: 'confirm',
} as const satisfies Record<UiSoundId, AudioUiSoundId>;

/** Shown once when a frame throws. The loop keeps running so the menus still work. */
export const GAME_APP_TEXT = {
  frameErrorTitle: 'Something broke',
  frameError: 'A frame failed to draw. Details are in the browser console.',
  frameErrorLog: '[gloss] frame failed',
} as const;
