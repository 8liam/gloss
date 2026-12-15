import type { SkyPresetId } from '../../contracts';

export interface SkyPreset {
  /** Degrees above the horizon. */
  readonly sunElevation: number;
  /** Degrees, 0 = -Z (library forward at yaw 0), increasing toward -X. */
  readonly sunAzimuth: number;
  readonly turbidity: number;
  readonly rayleigh: number;
  readonly mieCoefficient: number;
  readonly mieDirectionalG: number;
  /** Thin high cirrus drawn by SkyMesh itself. */
  readonly cirrusCoverage: number;
  readonly cirrusDensity: number;
  /** Volumetric / billboard cumulus. */
  readonly cloudCoverage: number;
  readonly cloudDensity: number;
  readonly cloudColor: number;
  readonly cloudShadeColor: number;
  readonly sunColor: number;
  readonly sunIntensity: number;
  readonly hemiSkyColor: number;
  readonly hemiGroundColor: number;
  readonly hemiIntensity: number;
  readonly fogColor: number;
  /** FogExp2 density per metre. Keep low: haze, not murk. */
  readonly fogDensity: number;
  readonly bloomStrength: number;
  readonly bloomThreshold: number;
  readonly exposure: number;
  /** Environment map intensity on every material. */
  readonly envIntensity: number;
  /** Multiplier on SkyMesh radiance so the physical sky sits near the lit scene's brightness. */
  readonly skyGain: number;
}

export const SKY_PRESETS = {
  'noon-bay': {
    sunElevation: 58,
    sunAzimuth: 35,
    turbidity: 1.2,
    rayleigh: 2.2,
    mieCoefficient: 0.004,
    mieDirectionalG: 0.82,
    cirrusCoverage: 0.25,
    cirrusDensity: 0.35,
    cloudCoverage: 0.4,
    cloudDensity: 1.1,
    cloudColor: 0xffffff,
    cloudShadeColor: 0xb4d4f0,
    sunColor: 0xfff6e8,
    sunIntensity: 2.9,
    hemiSkyColor: 0x9fd8ff,
    hemiGroundColor: 0x7fd6b8,
    hemiIntensity: 0.5,
    fogColor: 0xbfe8ff,
    fogDensity: 0.0012,
    bloomStrength: 0.22,
    bloomThreshold: 2.64,
    exposure: 0.8,
    envIntensity: 0.85,
    skyGain: 0.32,
  },
  'golden-hour': {
    sunElevation: 9,
    sunAzimuth: 70,
    turbidity: 4,
    rayleigh: 2.2,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.86,
    cirrusCoverage: 0.35,
    cirrusDensity: 0.4,
    cloudCoverage: 0.4,
    cloudDensity: 0.9,
    cloudColor: 0xffe2c0,
    cloudShadeColor: 0xc8a0c8,
    sunColor: 0xffc98a,
    sunIntensity: 2.6,
    hemiSkyColor: 0xffd9b0,
    hemiGroundColor: 0x8fb8c8,
    hemiIntensity: 0.9,
    fogColor: 0xffd8b8,
    fogDensity: 0.0022,
    bloomStrength: 0.55,
    bloomThreshold: 2.04,
    exposure: 1.2,
    envIntensity: 1,
    skyGain: 0.4,
  },
  'greenhouse-mist': {
    sunElevation: 42,
    sunAzimuth: -20,
    turbidity: 6,
    rayleigh: 1.4,
    mieCoefficient: 0.012,
    mieDirectionalG: 0.75,
    cirrusCoverage: 0.6,
    cirrusDensity: 0.6,
    cloudCoverage: 0.62,
    cloudDensity: 0.8,
    cloudColor: 0xf4fff4,
    cloudShadeColor: 0xc0dcc8,
    sunColor: 0xf4ffe8,
    sunIntensity: 2.4,
    hemiSkyColor: 0xe4ffe8,
    hemiGroundColor: 0x9fd89a,
    hemiIntensity: 1.3,
    fogColor: 0xe8fff0,
    fogDensity: 0.006,
    bloomStrength: 0.5,
    bloomThreshold: 2.04,
    exposure: 1.1,
    envIntensity: 1.1,
    skyGain: 0.32,
  },
  'media-dusk': {
    sunElevation: 3,
    sunAzimuth: 160,
    turbidity: 3,
    rayleigh: 3,
    mieCoefficient: 0.005,
    mieDirectionalG: 0.8,
    cirrusCoverage: 0.3,
    cirrusDensity: 0.3,
    cloudCoverage: 0.3,
    cloudDensity: 0.7,
    cloudColor: 0xffc8e8,
    cloudShadeColor: 0x6a6ab0,
    sunColor: 0xff9fc0,
    sunIntensity: 1.4,
    hemiSkyColor: 0x8fa0ff,
    hemiGroundColor: 0x40306a,
    hemiIntensity: 1,
    fogColor: 0x9a8ad8,
    fogDensity: 0.003,
    bloomStrength: 0.8,
    bloomThreshold: 1.68,
    exposure: 1.3,
    envIntensity: 1.2,
    skyGain: 0.6,
  },
  'cloud-interior': {
    sunElevation: 70,
    sunAzimuth: 0,
    turbidity: 8,
    rayleigh: 0.6,
    mieCoefficient: 0.02,
    mieDirectionalG: 0.6,
    cirrusCoverage: 0.8,
    cirrusDensity: 0.7,
    cloudCoverage: 0.75,
    cloudDensity: 0.7,
    cloudColor: 0xffffff,
    cloudShadeColor: 0xdce8f4,
    sunColor: 0xffffff,
    sunIntensity: 2,
    hemiSkyColor: 0xffffff,
    hemiGroundColor: 0xdfefff,
    hemiIntensity: 1.6,
    fogColor: 0xf4f9ff,
    fogDensity: 0.012,
    bloomStrength: 0.45,
    bloomThreshold: 2.16,
    exposure: 1.05,
    envIntensity: 1.2,
    skyGain: 0.3,
  },
} as const satisfies Record<SkyPresetId, SkyPreset>;

export const SKY_CONFIG = {
  /** Metres. SkyMesh box scale. */
  domeScale: 4500,
  /** Raymarched cloud slab, metres above sea level. */
  cloudBase: 420,
  cloudTop: 900,
  cloudDomeRadius: 4000,
  /** HDR multiplier so cloud whites survive tone mapping. */
  cloudBrightness: 2.4,
  /** Noise frequency per metre. */
  cloudNoiseScale: 0.0022,
  cloudWind: [6, 0, 2.5],
  /** Extinction per metre at density 1. */
  cloudExtinction: 0.012,
  /** Fade clouds toward the horizon over this many metres of ray distance. */
  cloudFadeDistance: 3600,
  billboard: { count: 22, radius: 1700, minAltitude: 300, maxAltitude: 600, minScale: 260, maxScale: 520, seed: 7 },
  /** Shadow camera half-size around the player, metres. */
  shadowExtent: 70,
  shadowDistance: 160,
  shadowBias: -0.0004,
  shadowNormalBias: 0.02,
  /** PMREM sigma for the environment map. */
  pmremSigma: 0.02,
} as const;
