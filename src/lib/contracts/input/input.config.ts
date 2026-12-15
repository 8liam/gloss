import type { InputFrame } from './input.types';

export const ACTION_IDS = [
  'forward',
  'back',
  'left',
  'right',
  'jump',
  'duck',
  'walk',
  'interact',
  'pause',
  'respawn',
  'photo-mode',
] as const;
export type ActionId = (typeof ACTION_IDS)[number];

/** Default keybinds as KeyboardEvent.code values. Mouse wheel also jumps. */
export const DEFAULT_KEYBINDS = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  duck: 'ControlLeft',
  walk: 'ShiftLeft',
  interact: 'KeyE',
  pause: 'Escape',
  respawn: 'KeyR',
  'photo-mode': 'KeyP',
} as const satisfies Record<ActionId, string>;

export const EMPTY_INPUT_FRAME: Readonly<InputFrame> = Object.freeze({
  forward: false,
  back: false,
  left: false,
  right: false,
  jump: false,
  duck: false,
  walk: false,
  interact: false,
  yaw: 0,
  pitch: 0,
});
