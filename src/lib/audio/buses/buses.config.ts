import type { AudioBus } from '../../contracts';

export const AUDIO_BUSES = ['master', 'music', 'sfx', 'ui', 'ambience'] as const satisfies readonly AudioBus[];

/** Bus volume smoothing, seconds (time constant). */
export const BUS_SMOOTHING = 0.05;

/** Master limiter: a hard-ratio compressor, then a soft clip as a ceiling the compressor cannot overshoot. */
export const LIMITER = {
  threshold: -6,
  knee: 2,
  ratio: 20,
  attack: 0.001,
  release: 0.2,
} as const;

/** Final tanh soft clip. Output never exceeds `ceiling`. */
export const SOFT_CLIP = {
  ceiling: 0.95,
  curveSize: 2049,
  oversample: '2x',
} as const satisfies { ceiling: number; curveSize: number; oversample: OverSampleType };

/** Music lowpass while paused. */
export const PAUSE_DUCK = { openHz: 20000, duckedHz: 700 } as const;
