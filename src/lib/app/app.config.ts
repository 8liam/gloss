import type { PipSituation } from '../story';

/** URL query flags the game page reads. */
export const APP_QUERY = {
  /** `?area=<area-id>`: skip boot and title, free roam in that area. */
  area: 'area',
  /** `?webgl`: force the WebGL2 backend. */
  webgl: 'webgl',
  /** `?preset=<graphics preset>`: override the graphics preset for this page load. */
  preset: 'preset',
  /** `?fastboot`: short boot sequence, for tests. */
  fastBoot: 'fastboot',
} as const;

/** Boot timing under `?fastboot`. */
export const FAST_BOOT_TIMING = { stepMs: 40, holdMs: 60 } as const;

/** Play-loop tuning. Seconds, speeds in u/s. */
export const PLAY_CONFIG = {
  /** A frame longer than this is clamped, so a stall never fast-forwards the sim. */
  maxFrameSeconds: 0.1,
  /** Pip comments the game raises itself, and how often at most. Same numbers as the terminal. */
  pip: { highSpeed: 1100, idleSeconds: 25, cooldownSeconds: 30 },
  /** A locked gate's hint repeats at most this often. Same number as the terminal. */
  lockedHintCooldownSeconds: 3,
} as const;

/** Pip situations the play loop raises. The UI and story raise the rest. */
export const PLAY_PIP_SITUATIONS = ['high-speed', 'idle', 'falling', 'minimize-clicked'] as const satisfies readonly PipSituation[];

/** HUD and toast copy. `{x}` is replaced. */
export const APP_TEXT = {
  promptTalk: '{x}  Talk',
  promptUse: '{x}  Use',
  questStarted: 'New task: {x}',
  questCompleted: 'Task complete: {x}',
  beatGhost: 'You beat Dash',
  lostGhost: 'Dash was faster',
  pointerHint: 'Click to look around',
} as const;

/** Toast titles for the game's own toasts. */
export const APP_TOAST_TITLES = { quest: 'Tasks', dash: 'Dash' } as const;

/** IndexedDB ghost store. The object store name is GHOST_STORE_NAME from contracts. */
export const GHOST_DB = {
  name: 'gloss',
  version: 1,
  /** Boot waits at most this long for stored ghosts (a blocked upgrade never resolves). */
  hydrateTimeoutMs: 1500,
} as const;

/** Level `sound` entities: a one-shot when the player enters the radius, then at most this often. */
export const SOUND_EMITTERS = { cooldownSeconds: 12 } as const;
