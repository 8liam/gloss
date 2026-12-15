/**
 * Panner settings, metres. The inverse model keeps far sources faintly
 * audible, which suits Source-scale levels (hundreds of metres across).
 * It ignores maxDistance, and the linear model would cut sources dead at
 * a hard range, so there is no maxDistance here.
 */
export const PANNER = {
  panningModel: 'HRTF',
  distanceModel: 'inverse',
  refDistance: 3,
  rolloffFactor: 1.1,
} as const satisfies {
  panningModel: PanningModelType;
  distanceModel: DistanceModelType;
  refDistance: number;
  rolloffFactor: number;
};

export const DEG_TO_RAD = Math.PI / 180;
/** Smoothing for listener and source moves, seconds. */
export const POSITION_SMOOTHING = 0.03;
