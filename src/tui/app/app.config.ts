import { PRESS_KEYS } from '../../lib/tui/input/input.config';

/** Frames per second the app asks tui for. */
export const APP_FPS = 60;

/** Keys the app handles itself, by `Key.base` or shortcut. In-game press keys come from `PRESS_KEYS`. */
export const APP_KEYS = {
  pause: PRESS_KEYS.pause,
  cruise: PRESS_KEYS.cruise,
  respawn: PRESS_KEYS.respawn,
  advance: ['enter', 'space', 'e'],
  back: ['escape', 'backspace'],
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
} as const;

/** Scripted input for `--bench`: keys held the whole run. */
export const BENCH_HELD = ['space', 'right'] as const;
