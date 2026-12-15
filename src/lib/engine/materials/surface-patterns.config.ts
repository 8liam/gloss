/** Shape constants for procedural surface patterns. Colours live in materials.config.ts. */
export const PATTERN_CONFIG = {
  tile: { groutWidth: 0.035, groutRoughness: 3 },
  grass: { noiseScale: 0.6, bladeFreq: 9 },
  sand: { speckleScale: 9 },
  wood: { grainFreq: 7 },
  screen: { scanPower: 2, sweepSpeed: 0.15 },
  brushed: { streakStretch: 0.05, roughnessVariance: 0.35 },
  water: { flowSpeed: 0.4 },
} as const;
