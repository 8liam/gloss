import type { PipSituation } from '../../story';

/** Terminal session glue tuning. Times in seconds, speeds in u/s. */
export const RUNTIME_CONFIG = {
  /** How long a toast stays up. */
  toastSeconds: 4.5,
  /** Most toasts on screen at once; older ones drop. */
  maxToasts: 3,
  /** A frame longer than this is clamped, so a stall never fast-forwards the sim. */
  maxFrameSeconds: 0.1,
  /** Pip comments: when they fire and how often at most. */
  pip: {
    highSpeed: 1100,
    idleSeconds: 25,
    cooldownSeconds: 30,
  },
  /** The area title card shows this long after entering an area. */
  titleCardSeconds: 2,
  /** Pip repeats a locked-exit hint for the same gate at most this often. */
  lockedHintCooldownSeconds: 3,
} as const;

/** Story plays the stored save. Free roam plays a throwaway copy with every area open. */
export const RUNTIME_MODES = ['story', 'free-roam'] as const;

/** Pip situations the terminal raises itself. The story raises 'strike'. */
export const TERMINAL_PIP_SITUATIONS = ['high-speed', 'falling', 'idle', 'minimize-clicked'] as const satisfies readonly PipSituation[];

/** Toast copy for game events. `{x}` is replaced. */
export const TOAST_TEXT = {
  checkpoint: 'Checkpoint',
  questStarted: 'New task: {x}',
  questCompleted: 'Task complete: {x}',
  routeFinished: 'Route {x}',
  beatGhost: 'You beat Dash',
  lostGhost: 'Dash was faster',
  orbPicked: 'Orb picked up. Deliver it fast.',
  orbDelivered: 'Orb delivered in {x}',
  collectible: 'Found a {x}',
  restored: '{x} restored',
} as const;
