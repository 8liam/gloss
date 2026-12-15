/** Bloom multiplier when accessibility.reduceBloom is on. */
export const REDUCED_BLOOM_FACTOR = 0.35;

export const POST_CONFIG = {
  bloomRadius: 0.35,
  /** Chromatic aberration strength at and above maxSpeed u/s. */
  chromaticAberration: { maxStrength: 1.6, minSpeed: 420, maxSpeed: 1400, scale: 1.05 },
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
  },
  smaa: { enabled: true },
} as const;
