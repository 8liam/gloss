/** Frames per second the app asks tui for. */
export const APP_FPS = 60;

/** Keys the app handles itself, by `Key.base` or shortcut. */
export const APP_KEYS = {
  pause: 'escape',
  cruise: 'f',
  respawn: 'r',
  advance: ['enter', 'space', 'e'],
  back: ['escape', 'backspace'],
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
} as const;

/** Scripted input for `--bench`: keys held the whole run. */
export const BENCH_HELD = ['space', 'right'] as const;
