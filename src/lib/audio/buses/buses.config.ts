import type { AudioBus } from '../../contracts';

export const AUDIO_BUSES = ['master', 'music', 'sfx', 'ui', 'ambience'] as const satisfies readonly AudioBus[];

/** Bus volume smoothing, seconds (time constant). */
export const BUS_SMOOTHING = 0.05;

/** Gentle master limiter so stacked chimes never clip. */
export const LIMITER = {
  threshold: -6,
  knee: 6,
  ratio: 8,
  attack: 0.003,
  release: 0.25,
} as const;

/** Music lowpass while paused. */
export const PAUSE_DUCK = { openHz: 20000, duckedHz: 700 } as const;
