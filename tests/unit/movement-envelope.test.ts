// Movement envelope for GLOSS level design.
//
// Drives @unsurf/cs-movement headlessly (player.input + player.yaw, never
// bindInput) at the game's fixed 64 Hz tick and measures the numbers level
// designers build around: bhop speed, ledge and step heights, gap lengths,
// surf angles, ladder speeds, and arbitrary convex brush collision.
// Measured values are printed at the end of the run; docs/research/movement.md
// quotes them.
import { afterAll, describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  PlayerController,
  World,
  brushFromAABB,
  brushFromOrientedBox,
  vec3,
  type Brush,
  type Plane,
  type Settings,
  type Vec3,
} from '@unsurf/cs-movement';

const TICK_HZ = 64;
const DT = 1 / TICK_HZ;
const DEG = Math.PI / 180;

/** Yaw (degrees) that makes `forward` point along +X. Yaw 0 looks down -Z. */
const YAW_POS_X = -90;
/** Yaw that makes `forward` point along -Z. `right` then points along +X. */
const YAW_NEG_Z = 0;

const FLOOR_HALF = 1_000_000;
const SETTLE_TICKS = 16;
const SEARCH_STEP = 0.25;

const BHOP = {
  seconds: 30,
  runUpSeconds: 1,
  /** Final speeds quoted in docs/research/movement.md. Pinned so a library bump cannot move them silently. */
  quotedFinalClampOn: 344.7,
  quotedFinalClampOff: 1337.8,
  quoteTolerance: 1,
} as const;

const LEDGE = {
  wallX: 32,
  /** Jumps start with the hull 0.5u from the wall, so air control is not the limit. */
  flushGap: 0.5,
  searchMax: 128,
  timeoutSeconds: 3,
} as const;

const GAP = {
  /** Origin sits this far past the takeoff edge: hull still overlaps by 0.1u. */
  takeoffOverhang: 15.9,
  searchMax: 512,
  timeoutSeconds: 3,
  fallLimit: -100,
} as const;

const SURF = {
  rideSeconds: 1,
  entrySpeed: 600,
  rampHalf: vec3(256, 64, 8192),
  spawnAbove: 40,
} as const;

const LADDER = {
  measureSeconds: 1,
  volumeMin: vec3(60, 0, -24),
  volumeMax: vec3(100, 2048, 24),
  wallMax: vec3(140, 2048, 64),
  startX: 20,
} as const;

/** Tolerances on measured values, in the measured value's own unit. */
const TOL = {
  height: 1,
  speed: 2,
  gap: 2,
} as const;

type Measured = Record<string, string>;
const measured: Measured = {};
const record = (key: string, value: number, unit: string): void => {
  measured[key] = `${value.toFixed(1)} ${unit}`;
};

afterAll(() => {
  console.log(['movement envelope @ 64 Hz:', ...Object.entries(measured).map(([k, v]) => `  ${k}: ${v}`)].join('\n'));
});

// -- Helpers ------------------------------------------------------------------

function makeSettings(overrides: Partial<Settings> = {}): Settings {
  return { ...structuredClone(DEFAULT_SETTINGS), ...overrides };
}

function flatWorld(): World {
  const world = new World();
  world.solids.push(brushFromAABB(vec3(-FLOOR_HALF, -64, -FLOOR_HALF), vec3(FLOOR_HALF, 0, FLOOR_HALF)));
  return world;
}

function ticks(seconds: number): number {
  return Math.round(seconds * TICK_HZ);
}

function run(player: PlayerController, seconds: number, each?: (tick: number) => boolean): void {
  const n = ticks(seconds);
  for (let i = 0; i < n; i++) {
    player.tick(DT);
    if (each?.(i) === true) return;
  }
}

function settle(player: PlayerController): void {
  for (let i = 0; i < SETTLE_TICKS; i++) player.tick(DT);
}

/** Yaw (degrees) whose forward vector points along the horizontal velocity. */
function headingYaw(v: Vec3): number {
  return Math.atan2(-v.x, -v.z) / DEG;
}

/** Largest value in [0, max] for which `ok` holds, assuming monotonic failure above it. */
function searchMax(max: number, ok: (value: number) => boolean): number {
  let lo = 0;
  let hi = max;
  if (!ok(lo)) return Number.NaN;
  while (hi - lo > SEARCH_STEP) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

// -- a. Bhop + air-strafe -------------------------------------------------------

interface BhopResult {
  /** Horizontal speed at the final tick of the 30 s run. */
  finalSpeed: number;
  /** Peak horizontal speed seen over the run. */
  peakSpeed: number;
  /** Wall-clock milliseconds spent simulating the run. */
  wallMs: number;
}

/**
 * Run up for 1 s, then autobhop for 30 s holding one strafe key per hop
 * (alternating each hop) with yaw locked to the velocity heading, so the
 * strafe wish stays perpendicular to velocity: the optimal Source air-strafe.
 */
function bhopStrafe(settings: Settings): BhopResult {
  const player = new PlayerController(flatWorld(), settings, vec3(0, 1, 0));
  settle(player);
  player.yaw = YAW_POS_X;
  player.input.forward = true;
  run(player, BHOP.runUpSeconds);
  player.input.forward = false;
  player.input.jump = true;

  let strafeRight = true;
  let wasGrounded = player.onGround;
  let peakSpeed = 0;
  const start = performance.now();
  run(player, BHOP.seconds, () => {
    if (!wasGrounded && player.onGround) strafeRight = !strafeRight;
    wasGrounded = player.onGround;
    player.yaw = headingYaw(player.velocity);
    player.input.right = strafeRight;
    player.input.left = !strafeRight;
    peakSpeed = Math.max(peakSpeed, player.horizontalSpeed);
    return false;
  });
  return { finalSpeed: player.horizontalSpeed, peakSpeed, wallMs: performance.now() - start };
}

describe('a. autobhop with scripted air-strafe, 30 s', () => {
  const combos = [
    { bhopSpeedClamp: true, noPrestrafe: true },
    { bhopSpeedClamp: true, noPrestrafe: false },
    { bhopSpeedClamp: false, noPrestrafe: true },
    { bhopSpeedClamp: false, noPrestrafe: false },
  ] as const;

  const results = new Map<string, BhopResult>();
  for (const combo of combos) {
    const label = `clamp=${combo.bhopSpeedClamp} nopre=${combo.noPrestrafe}`;
    it(label, () => {
      const result = bhopStrafe(makeSettings({ autobhop: true, ...combo }));
      results.set(label, result);
      record(`bhop final speed (${label})`, result.finalSpeed, 'u/s');
      record(`bhop peak speed (${label})`, result.peakSpeed, 'u/s');
      record(`bhop sim wall time (${label})`, result.wallMs, 'ms for 30 s');
      const quoted = combo.bhopSpeedClamp ? BHOP.quotedFinalClampOn : BHOP.quotedFinalClampOff;
      expect(Math.abs(result.finalSpeed - quoted)).toBeLessThan(BHOP.quoteTolerance);
      if (combo.bhopSpeedClamp) {
        // Takeoff clamped to 1.1 x 250 = 275; one hop of strafing adds the rest.
        expect(result.peakSpeed).toBeLessThan(400);
        expect(result.peakSpeed).toBeGreaterThan(275);
      } else {
        // Speed compounds: well past run speed after 30 s.
        expect(result.finalSpeed).toBeGreaterThan(1000);
      }
    });
  }

  it('noPrestrafe does not cap autobhop speed (walkMove never runs between hops)', () => {
    const on = bhopStrafe(makeSettings({ bhopSpeedClamp: false, noPrestrafe: true }));
    const off = bhopStrafe(makeSettings({ bhopSpeedClamp: false, noPrestrafe: false }));
    expect(on.finalSpeed).toBeCloseTo(off.finalSpeed, 6);
  });
});

// -- b. Ledge and step heights -----------------------------------------------------

type LedgeMode = 'standing-jump' | 'crouch-jump' | 'walk';

/** Can the player get on top of a block of height `h` starting flush-ish against it? */
function reachesLedge(h: number, mode: LedgeMode): boolean {
  const world = flatWorld();
  if (h > 0) world.solids.push(brushFromAABB(vec3(LEDGE.wallX, 0, -512), vec3(LEDGE.wallX + 512, h, 512)));
  const startX = mode === 'walk' ? -64 : LEDGE.wallX - 16 - LEDGE.flushGap;
  const player = new PlayerController(world, makeSettings({ autobhop: false }), vec3(startX, 1, 0));
  settle(player);
  player.yaw = YAW_POS_X;
  player.input.forward = true;
  player.input.jump = mode !== 'walk';

  let onTop = false;
  run(player, LEDGE.timeoutSeconds, () => {
    if (player.input.jump && !player.onGround) player.input.jump = false;
    if (mode === 'crouch-jump' && !player.onGround && player.velocity.y <= 0) player.input.duck = true;
    onTop = player.onGround && player.origin.x > LEDGE.wallX + 1 && Math.abs(player.origin.y - h) < 0.1;
    return onTop;
  });
  return onTop;
}

describe('b. ledge and step heights', () => {
  it('max standing-jump ledge', () => {
    const h = searchMax(LEDGE.searchMax, (v) => reachesLedge(v, 'standing-jump'));
    record('max standing-jump ledge', h, 'u');
    expect(h).toBeGreaterThan(56 - TOL.height);
    expect(h).toBeLessThan(57 + TOL.height);
  });

  it('max crouch-jump ledge (duck at apex)', () => {
    const h = searchMax(LEDGE.searchMax, (v) => reachesLedge(v, 'crouch-jump'));
    record('max crouch-jump ledge', h, 'u');
    // Apex 57 + duck pulls feet up 72 - 54 = 18.
    expect(h).toBeGreaterThan(75 - TOL.height);
    expect(h).toBeLessThan(75 + TOL.height);
  });

  it('max step height (walking, no jump)', () => {
    const h = searchMax(LEDGE.searchMax, (v) => reachesLedge(v, 'walk'));
    record('max step height', h, 'u');
    expect(h).toBeGreaterThan(18 - TOL.height);
    expect(h).toBeLessThanOrEqual(18 + TOL.height);
  });
});

// -- c. Gap lengths ------------------------------------------------------------------

/** Jump from a flat edge at `speed` along +X; land on a platform `gap` units away? */
function clearsGap(gap: number, speed: number): boolean {
  const world = new World();
  world.solids.push(brushFromAABB(vec3(-4096, -64, -512), vec3(0, 0, 512)));
  world.solids.push(brushFromAABB(vec3(gap, -64, -512), vec3(gap + 4096, 0, 512)));
  const settings = makeSettings({ autobhop: false, bhopSpeedClamp: false });
  const player = new PlayerController(world, settings, vec3(GAP.takeoffOverhang, 1, 0));
  settle(player);
  player.yaw = YAW_POS_X;
  player.velocity.x = speed;
  player.input.forward = true;
  player.input.jump = true;

  let landed = false;
  run(player, GAP.timeoutSeconds, () => {
    if (player.input.jump && !player.onGround) player.input.jump = false;
    if (player.origin.y < GAP.fallLimit) return true;
    landed = player.onGround && player.origin.x > gap && player.origin.y > -0.1;
    return landed;
  });
  return landed;
}

describe('c. max horizontal gap, flat takeoff and landing', () => {
  for (const speed of [250, 400] as const) {
    it(`at ${speed} u/s`, () => {
      const gap = searchMax(GAP.searchMax, (g) => clearsGap(g, speed));
      record(`max gap at ${speed} u/s`, gap, 'u');
      // Airtime 2 * 301.99 / 800 = 0.755 s; hull 32u wide adds up to 32u of reach.
      const flight = speed * ((2 * Math.sqrt(2 * 800 * 57)) / 800);
      expect(gap).toBeGreaterThan(flight);
      expect(gap).toBeLessThan(flight + 32 + TOL.gap);
    });
  }
});

// -- d. Surf -------------------------------------------------------------------------

interface SurfResult {
  surfedTicks: number;
  groundedTicks: number;
  entrySpeed: number;
  exitSpeed: number;
  exitSpeed3d: number;
}

/**
 * Ramp tilted `angle` degrees from horizontal, running along Z, face
 * descending toward -X. Player drops on the face moving -Z at entry speed
 * and holds `right` (+X, into the ramp) with yaw along -Z, as a surfer does.
 */
function surfRamp(angle: number): SurfResult {
  const a = angle * DEG;
  const ax = vec3(Math.cos(a), Math.sin(a), 0);
  const ay = vec3(-Math.sin(a), Math.cos(a), 0);
  const az = vec3(0, 0, 1);
  const center = vec3(0, 0, 0);
  const world = new World();
  world.solids.push(brushFromOrientedBox(center, SURF.rampHalf, ax, ay, az));

  const top = vec3(ay.x * SURF.rampHalf.y, ay.y * SURF.rampHalf.y, 0);
  const player = new PlayerController(world, makeSettings(), vec3(top.x, top.y + SURF.spawnAbove, SURF.rampHalf.z - 256));
  player.velocity.z = -SURF.entrySpeed;
  player.yaw = YAW_NEG_Z;
  player.input.right = true;

  let surfedTicks = 0;
  let groundedTicks = 0;
  run(player, SURF.rideSeconds, () => {
    if (player.surfing) surfedTicks++;
    if (player.onGround) groundedTicks++;
    return false;
  });
  const v = player.velocity;
  return {
    surfedTicks,
    groundedTicks,
    entrySpeed: SURF.entrySpeed,
    exitSpeed: player.horizontalSpeed,
    exitSpeed3d: Math.hypot(v.x, v.y, v.z),
  };
}

describe('d. surf ramps via brushFromOrientedBox', () => {
  for (const angle of [50, 60, 70] as const) {
    it(`${angle} deg ramp surfs and holds speed`, () => {
      const r = surfRamp(angle);
      record(`surf ${angle} deg horizontal speed after ${SURF.rideSeconds} s`, r.exitSpeed, 'u/s');
      record(`surf ${angle} deg 3D speed after ${SURF.rideSeconds} s`, r.exitSpeed3d, 'u/s');
      expect(r.surfedTicks).toBeGreaterThan(ticks(SURF.rideSeconds) / 2);
      expect(r.groundedTicks).toBe(0);
      expect(r.exitSpeed).toBeGreaterThanOrEqual(r.entrySpeed - TOL.speed);
      expect(r.exitSpeed3d).toBeGreaterThan(r.entrySpeed);
    });
  }

  it('40 deg ramp is standable, not surf', () => {
    const r = surfRamp(40);
    expect(r.groundedTicks).toBeGreaterThan(0);
    expect(r.surfedTicks).toBe(0);
  });

  it('band edges: 45 deg standable, 46 deg surf (STANDABLE_NORMAL 0.7 = 45.57 deg)', () => {
    const standable = surfRamp(45);
    expect(standable.surfedTicks).toBe(0);
    expect(standable.groundedTicks).toBeGreaterThan(0);
    expect(surfRamp(46).surfedTicks).toBeGreaterThan(0);
  });
});

// -- e. Ladders ----------------------------------------------------------------------

function ladderWorld(): World {
  const world = flatWorld();
  world.solids.push(brushFromAABB(vec3(LADDER.volumeMax.x, 0, -64), LADDER.wallMax));
  world.ladders.push({ ...brushFromAABB(LADDER.volumeMin, LADDER.volumeMax), facing: vec3(-1, 0, 0) });
  return world;
}

/** Walk into the ladder, then measure vertical speed over one second of climbing. */
function climbSpeed(yaw: number, strafeRight: boolean): number {
  const player = new PlayerController(ladderWorld(), makeSettings(), vec3(LADDER.startX, 1, 0));
  settle(player);
  player.yaw = YAW_POS_X;
  player.input.forward = true;
  run(player, 2, () => player.onLadder !== null);
  expect(player.onLadder).not.toBeNull();
  player.yaw = yaw;
  player.input.right = strafeRight;
  run(player, 0.25);
  const y0 = player.origin.y;
  run(player, LADDER.measureSeconds);
  expect(player.onLadder).not.toBeNull();
  return (player.origin.y - y0) / LADDER.measureSeconds;
}

describe('e. ladders', () => {
  it('climb speed facing the ladder (W only)', () => {
    const speed = climbSpeed(YAW_POS_X, false);
    record('ladder climb speed', speed, 'u/s');
    expect(speed).toBeCloseTo(200, 0);
  });

  it('fastclimb, 45 deg off with W + strafe', () => {
    const speed = climbSpeed(YAW_POS_X + 45, true);
    record('ladder fastclimb speed', speed, 'u/s');
    expect(speed).toBeCloseTo(200 * Math.SQRT2, 0);
  });

  it('jump-off speed', () => {
    const player = new PlayerController(ladderWorld(), makeSettings(), vec3(LADDER.startX, 1, 0));
    settle(player);
    player.yaw = YAW_POS_X;
    player.input.forward = true;
    run(player, 2, () => player.onLadder !== null);
    run(player, 0.5);
    player.input.jump = true;
    player.tick(DT);
    expect(player.onLadder).toBeNull();
    record('ladder jump-off speed', player.horizontalSpeed, 'u/s');
    expect(player.velocity.x).toBeCloseTo(-270, 0);
  });
});

// -- f. Arbitrary convex brushes -------------------------------------------------------

/** Wedge: x in [0, run], top surface rising y = x * rise / run, z in [-half, half]. */
function wedge(run: number, rise: number, half: number): Brush {
  const len = Math.hypot(run, rise);
  const slope: Plane = { normal: vec3(-rise / len, run / len, 0), dist: 0 };
  return {
    planes: [
      slope,
      { normal: vec3(0, -1, 0), dist: 0 },
      { normal: vec3(1, 0, 0), dist: run },
      { normal: vec3(0, 0, 1), dist: half },
      { normal: vec3(0, 0, -1), dist: half },
    ],
    min: vec3(0, 0, -half),
    max: vec3(run, rise, half),
  };
}

describe('f. hand-built convex brushes', () => {
  it('45 deg wedge: lands on the sloped plane, not its AABB', () => {
    const world = new World();
    world.solids.push(wedge(128, 128, 256));
    // x = 40 is inside the wedge AABB (top y = 128) but above the slope (y = 40).
    const player = new PlayerController(world, makeSettings(), vec3(40, 140, 0));
    run(player, 1.5, () => player.onGround);
    expect(player.onGround).toBe(true);
    // The hull's +X bottom edge touches the slope first, so feet rest at y = x + 16.
    expect(player.groundNormal.y).toBeCloseTo(Math.SQRT1_2, 6);
    expect(Math.abs(player.groundNormal.x)).toBeCloseTo(Math.SQRT1_2, 6);
    expect(player.origin.y).toBeCloseTo(40 + 16, 0);
    record('wedge 45 deg rest height at x=40', player.origin.y, 'u');
  });

  it('wedge back face blocks horizontal movement', () => {
    const world = flatWorld();
    world.solids.push(wedge(128, 128, 256));
    const player = new PlayerController(world, makeSettings(), vec3(300, 1, 0));
    settle(player);
    player.yaw = -YAW_POS_X; // forward along -X, into the vertical back face
    player.input.forward = true;
    run(player, 2);
    expect(player.origin.x).toBeCloseTo(128 + 16, 0);
  });

  it('60 deg wedge surfs', () => {
    const run60 = 64;
    const rise60 = run60 * Math.tan(60 * DEG);
    const world = new World();
    world.solids.push(wedge(run60, rise60, 256));
    const player = new PlayerController(world, makeSettings(), vec3(20, rise60 + 20, 0));
    let surfed = false;
    run(player, 1, () => {
      surfed ||= player.surfing;
      return false;
    });
    expect(surfed).toBe(true);
  });
});
