/**
 * Terminal key bases (as `frame.held` and `Key.base` name them) for each
 * action. Several keys per action: arrows for people, letters for terminals
 * that send arrows as escape sequences slowly.
 */
export const HELD_KEYS = {
  forward: ['w'],
  back: ['s'],
  left: ['a'],
  right: ['d'],
  jump: ['space'],
  /** Ctrl alone only arrives with the kitty keyboard protocol, so C is the real duck key. */
  duck: ['c', 'ctrl'],
  walk: ['shift'],
  interact: ['e'],
  yawLeft: ['left', 'j'],
  yawRight: ['right', 'l'],
  pitchUp: ['up', 'i'],
  pitchDown: ['down', 'k'],
} as const;

export type HeldAction = keyof typeof HELD_KEYS;

/** Keys read on press, not held. */
export const PRESS_KEYS = {
  pause: 'escape',
  /** Toggles holding forward, for terminals that drop a held key when another is pressed. */
  cruise: 'f',
  respawn: 'r',
  quit: 'ctrl+c',
} as const;

/** Mouse steering: pointer columns from the centre, as a fraction of half the width. */
export const MOUSE_STEER = {
  /** No turn inside this fraction. */
  deadzone: 0.12,
  /** Response curve exponent: above 1 gives finer control near the centre. */
  curve: 1.6,
} as const;
