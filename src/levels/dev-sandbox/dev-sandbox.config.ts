/** Fake snapshot driver for the dev showcase. Source units unless noted. */
export const FAKE_SIM_CONFIG = {
  /** Fast-line traversal speed range, u/s; speed oscillates so FOV kick and speed lines show. */
  minSpeed: 380,
  maxSpeed: 1500,
  /** Seconds per speed oscillation. */
  speedPeriod: 9,
  eyeHeight: 64,
  /** Seconds between fake landings. */
  landingInterval: 6,
  landingFallSpeed: 700,
  landPunch: 6,
  /** Gloss painting: cells within this radius of the player move toward glossy. */
  paintRadius: 260,
  /** Gloss gained per second at max speed. */
  paintRate: 0.9,
  /** Look-ahead along the path for yaw/pitch, in path fraction. */
  lookAhead: 0.01,
  /** Flattener patrol, u/s. */
  flattenerSpeed: 120,
} as const;

/** Showcase query flags read by src/main.ts. */
export const SHOWCASE_QUERY = {
  preset: 'preset',
  sky: 'sky',
  forceWebGL: 'webgl',
  frameGraph: 'graph',
  noMotion: 'nomotion',
  /** Comma list of boolean graphics toggles to switch off, e.g. ?off=bloom,shadows. */
  off: 'off',
  /** Start in the fly camera at this pose instead of following the fake player. */
  fly: 'fly',
  /** Fake sim does not paint the gloss field, so the authored flat region stays flat. */
  noPaint: 'nopaint',
  /** Fixed camera for screenshots: ?pose=x,y,z,yaw,pitch (metres, degrees). */
  pose: 'pose',
  /** Expose window.__glossShowcase so e2e can change settings at runtime. */
  testHook: 'testhook',
} as const;

/** Fly camera start pose, metres / degrees. */
export const SHOWCASE_FLY_START = { position: [6, 9, 22], yaw: 15, pitch: -12 } as const;
