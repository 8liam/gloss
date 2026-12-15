import { GHOST_STORE_NAME, SAVE_STORAGE_KEY, SETTINGS_STORAGE_KEY } from '../../contracts';

/** Folder under $XDG_CONFIG_HOME (or ~/.config) that holds every terminal file. */
export const CONFIG_FOLDER = 'gloss';
/** Fallback config root under the home directory when XDG_CONFIG_HOME is unset. */
export const HOME_CONFIG_ROOT = '.config';

/** Appended to a file that is not JSON before it is set aside. */
export const CORRUPT_SUFFIX = '.corrupt';

/** Storage key for terminal-only preferences. */
export const TERMINAL_PREFS_KEY = 'gloss.terminal.v1';
export const TERMINAL_PREFS_FORMAT_VERSION = 1;

/** Storage key to file name. Unknown keys fall back to `<key>.json`. */
export const FILE_NAMES: Readonly<Record<string, string>> = {
  [SAVE_STORAGE_KEY]: 'save.json',
  [SETTINGS_STORAGE_KEY]: 'settings.json',
  [TERMINAL_PREFS_KEY]: 'terminal.json',
  [GHOST_STORE_NAME]: 'ghosts.json',
};

/** Turn rate limits and default, degrees per second at full deflection. */
export const TURN_RATE = { min: 45, max: 360, step: 15, default: 150 } as const;

export const TERMINAL_PREFS_DEFAULTS = {
  turnRate: TURN_RATE.default,
  /** Pitch follows yaw speed scaled by this. */
  pitchRateScale: 0.6,
  /** Mouse X offset from the screen centre steers yaw. Off: it takes the mouse from text selection. */
  mouseSteer: false,
  /** Terminal bell on checkpoints, quests and route finishes. */
  bell: false,
} as const;
