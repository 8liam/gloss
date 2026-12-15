/** Panner settings, metres. */
export const PANNER = {
  panningModel: 'HRTF',
  distanceModel: 'inverse',
  refDistance: 3,
  maxDistance: 120,
  rolloffFactor: 1.1,
} as const satisfies {
  panningModel: PanningModelType;
  distanceModel: DistanceModelType;
  refDistance: number;
  maxDistance: number;
  rolloffFactor: number;
};

export const DEG_TO_RAD = Math.PI / 180;
/** Smoothing for listener and source moves, seconds. */
export const POSITION_SMOOTHING = 0.03;
