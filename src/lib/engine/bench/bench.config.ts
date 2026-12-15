export const BENCH_CONFIG = {
  /** Query flag; `?bench` uses the default duration, `?bench=20` runs 20 s. */
  query: 'bench',
  defaultSeconds: 10,
  /** Frames ignored at the start (shader compiles, PMREM). */
  warmupFrames: 30,
  /** Fixed orbit, metres: centre, radius, height, seconds per lap, look-down pitch. */
  path: { centre: [0, 0, -20], radius: 55, height: 14, lapSeconds: 20, pitch: -10 },
  percentile: 0.95,
  logPrefix: '[gloss bench]',
} as const;
