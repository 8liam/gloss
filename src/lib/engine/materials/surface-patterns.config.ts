/** Shape constants for procedural surface patterns. Colours live in materials.config.ts. */
export const PATTERN_CONFIG = {
  tile: { groutWidth: 0.035, groutRoughness: 3 },
  grass: { noiseScale: 0.6, bladeFreq: 9 },
  sand: { speckleScale: 9 },
  /** Pattern units are metres (wood patternScale 1). */
  wood: {
    plankWidth: 0.22,
    plankLength: 2.4,
    /** Seam half-widths as a fraction of plank width / length. */
    seamWidth: 0.05,
    endSeamWidth: 0.006,
    seamShade: 0.55,
    seamRoughness: 0.6,
    /** Grain frequency per metre: long streaks along the plank, tight across it. */
    grainAlong: 1.2,
    grainAcross: 28,
    grainAmount: 0.35,
    /** Per-plank tone shift toward the accent colour. */
    toneVariance: 0.45,
    /** Keeps hash seeds positive (hash reads them as uint) for levels at negative coordinates. */
    hashOffset: 65536,
    plankStride: 131,
  },
  /** Scan bands per pattern unit stay coarse: fine bands alias into moire at distance. */
  screen: { scanPower: 2, scanAmount: 0.18, sweepScale: 0.4, sweepAmount: 0.35, sweepSpeed: 0.15 },
  /** Glass sweep, metres: band period along the diagonal, widths as fractions of the period. */
  glass: {
    period: 48,
    slope: 0.7,
    parallax: 0.25,
    softWidth: 0.12,
    sharpWidth: 0.01,
    sharpOffset: 0.16,
    softIntensity: 0.35,
    sharpIntensity: 0.8,
  },
  brushed: { streakStretch: 0.05, roughnessVariance: 0.35 },
  water: { flowSpeed: 0.4 },
} as const;
