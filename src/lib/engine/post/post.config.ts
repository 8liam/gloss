/** Bloom multiplier when accessibility.reduceBloom is on. */
export const REDUCED_BLOOM_FACTOR = 0.35;

export const POST_CONFIG = {
  bloomRadius: 0.35,
  /** Bloom before a sky preset sets its own. */
  defaultBloom: { strength: 0.4, threshold: 0.9 },
  /** Chromatic aberration strength at full speed factor (CAMERA_CONFIG.speedFactor sets the speed range). */
  chromaticAberration: { maxStrength: 1.6, scale: 1.05 },
  vignette: { strength: 0.18, radius: 0.9, softness: 0.6 },
  /** Display-space grade after AgX: AgX's base look is muted; Frutiger Aero is not. */
  grade: { saturation: 1.45, contrast: 1.12 },
  gtao: { radius: 0.6, thickness: 1, scale: 1, samples: 12, resolutionScale: 0.5 },
  /** AO blend: 1 = full occlusion. Keeps the world bright. */
  aoIntensity: 0.65,
  lensFlare: {
    threshold: 0.6,
    ghostSamples: 4,
    ghostSpacing: 0.25,
    ghostAttenuation: 25,
    tint: [0.75, 0.9, 1],
    downSampleRatio: 4,
    strength: 0.35,
  },
  godRays: {
    /** Screen-space radial samples toward the sun. */
    samples: 32,
    decay: 0.95,
    density: 0.9,
    weight: 0.42,
    /** Fade rays as the sun leaves the view; dot(viewDir, sunDir) below this gives zero. */
    minFacing: 0.2,
    tint: [1, 0.97, 0.88],
    /** Exponential falloff of the ray mask with screen distance from the sun. */
    sunFalloff: 6,
    /** Depth at or above this counts as sky (cleared depth). */
    skyDepth: 0.99999,
    /** Metres along the sun direction used to project the sun to screen space. */
    projectDistance: 1000,
  },
} as const;
