export const WATER_CONFIG = {
  /** Linear-space colours as sRGB hex. */
  shallowColor: 0x3ff0e6,
  deepColor: 0x0a8fc8,
  foamColor: 0xffffff,
  /** Metres of water before the deep colour takes over. */
  absorptionDepth: 3.5,
  /** Metres of depth difference that reads as a shoreline. */
  foamDepth: 0.45,
  foamNoiseScale: 2.2,
  waveScale: 0.35,
  waveSpeed: 0.55,
  /** Normal perturbation strength. */
  waveStrength: 0.16,
  /** Finite-difference step for normals, metres. */
  normalEpsilon: 0.08,
  refractionStrength: 0.035,
  reflectionDistortion: 0.03,
  fresnelBase: 0.04,
  sunSpecularPower: 520,
  sunSpecularIntensity: 6,
  /** Cheap path opacity. */
  cheapOpacity: 0.9,
  /** Cheap path: cap on fresnel reflection so grazing water keeps its turquoise. */
  cheapReflectivity: 0.55,
  /** Cheap path: 0 = shallow colour, 1 = deep colour. */
  cheapDepthMix: 0.35,
  /** Metres. Bodies larger than this (open sea) reflect a sky gradient instead of a planar reflector pass. */
  reflectorMaxSize: 200,
  /** Metres. Bodies larger than this get no bubbles (they would spread too thin to see). */
  bubbleMaxBodySize: 200,
  /** Default sky reflection tint before a sky preset sets it. */
  cheapZenith: 0x6cc8ff,
  cheapHorizon: 0xe8fbff,
} as const;

export const BUBBLE_CONFIG = {
  /** Metres below the surface where bubbles spawn. */
  spawnDepth: 4,
  /** Metres above the surface they rise before popping. */
  overshoot: 0.6,
  minRadius: 0.04,
  maxRadius: 0.16,
  /** Metres per second. */
  riseSpeed: 0.7,
  wobble: 0.12,
  rimPower: 2.5,
  rimIntensity: 1.6,
  color: 0xe6ffff,
  seed: 11,
} as const;
