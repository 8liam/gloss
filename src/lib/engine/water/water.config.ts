export const WATER_CONFIG = {
  /** Linear-space colours as sRGB hex. */
  shallowColor: 0x36c0bb,
  deepColor: 0x0082c3,
  foamColor: 0xffffff,
  /** Metres of water before the deep colour takes over. */
  absorptionDepth: 3.5,
  /** Metres of depth difference that reads as a shoreline. */
  foamDepth: 0.45,
  foamNoiseScale: 2.2,
  /** Foam breakup: noise drift speed and how much of the foam the noise modulates (0..1). */
  foam: { speed: 0.6, noiseAmount: 0.6 },
  waveScale: 0.35,
  waveSpeed: 0.55,
  /** Normal perturbation strength. */
  waveStrength: 0.16,
  /** Second wave octave relative to the first. */
  secondOctave: { frequency: 2.3, drift: 0.7, timeScale: 1.4, amplitude: 0.5 },
  /** Finite-difference step for normals, metres. */
  normalEpsilon: 0.08,
  refractionStrength: 0.035,
  /** Brightens the refracted scene before tinting. */
  refractionGain: 1.25,
  /** How opaque the water gets once deeper than absorptionDepth (0..1). */
  absorptionOpacity: 0.85,
  reflectionDistortion: 0.03,
  /** 0..1: how far the planar reflection is tinted toward foamTint. */
  reflectionTint: 0.65,
  /** Shallow highlight colour (style guide aqua-foam). */
  foamTint: 0x73ded7,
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
