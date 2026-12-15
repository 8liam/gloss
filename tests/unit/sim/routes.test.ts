import { describe, expect, it } from 'vitest';
import type { Level } from '../../../src/lib/contracts';
import { deserializeGhost, FixedStepLoop, GameSim, runAutopilot, serializeGhost, type Ghost } from '../../../src/lib/sim';
import { GHOST_POSITION_SCALE, GHOST_YAW_SCALE } from '../../../src/lib/sim/routes/routes.config';
import { loadFixtureCourse } from '../../fixtures/fixture-course';
import { fixtureSim, frame, ofType, stepFor } from './helpers';

const ROUTE_ID = 'fixture-fast-line';

function recordGhost(): Ghost {
  const { sim } = fixtureSim();
  const result = runAutopilot(sim, ROUTE_ID, { maxSeconds: 60 });
  expect(result.finished).toBe(true);
  const ghost = sim.lastGhost;
  if (!ghost) throw new Error('no ghost recorded');
  return ghost;
}

describe('ghosts', () => {
  const ghost = recordGhost();

  it('records one frame per timed tick', () => {
    expect(ghost.routeId).toBe(ROUTE_ID);
    expect(ghost.frames.length / 4).toBe(Math.round(ghost.seconds * 64));
  });

  it('round-trips through a compact string', () => {
    const text = serializeGhost(ghost);
    expect(text.startsWith(`g1:${ROUTE_ID}:64:`)).toBe(true);
    // Far smaller than raw float32 frames.
    expect(text.length).toBeLessThan(ghost.frames.byteLength / 2);
    const back = deserializeGhost(text);
    expect(back.routeId).toBe(ghost.routeId);
    expect(back.seconds).toBe(ghost.seconds);
    expect(back.frames.length).toBe(ghost.frames.length);
    back.frames.forEach((v, i) => {
      const tolerance = i % 4 === 3 ? 1 / GHOST_YAW_SCALE : 1 / GHOST_POSITION_SCALE;
      expect(Math.abs(v - (ghost.frames[i] ?? NaN))).toBeLessThanOrEqual(tolerance);
    });
    expect(serializeGhost(back)).toBe(text);
  });

  it('rejects garbage', () => {
    expect(() => deserializeGhost('hello')).toThrow();
    expect(() => deserializeGhost('g1:BAD ID:64:1:AA==')).toThrow();
  });

  it('plays back as a GhostSnapshot during a race', () => {
    const { sim, events } = fixtureSim();
    sim.setGhost(ROUTE_ID, deserializeGhost(serializeGhost(ghost)));
    let seen = 0;
    sim.bus.on('route/started', () => {
      seen = sim.tick;
    });
    const result = runAutopilot(sim, ROUTE_ID, { maxSeconds: 60 });
    expect(result.finished).toBe(true);
    expect(seen).toBeGreaterThan(0);
    expect(ofType(events, 'route/started')[0]?.ghost).toBe(true);
    const finished = ofType(events, 'route/finished')[0];
    // Same inputs, same physics: the replay ties the ghost, so it does not beat it.
    expect(finished?.beatGhost).toBe(false);
  });

  it('reports beatGhost true against a slower ghost', () => {
    const { sim, events } = fixtureSim();
    sim.setGhost(ROUTE_ID, { ...ghost, seconds: ghost.seconds + 1 });
    expect(runAutopilot(sim, ROUTE_ID, { maxSeconds: 60 }).finished).toBe(true);
    expect(ofType(events, 'route/finished')[0]?.beatGhost).toBe(true);
  });

  it('exposes the ghost in snapshots while a run is timed', () => {
    const { sim } = fixtureSim();
    sim.setGhost(ROUTE_ID, ghost);
    for (let i = 0; i < 40; i++) sim.step({ forward: true, back: false, left: false, right: false, jump: false, duck: false, walk: false, interact: false, yaw: -90, pitch: 0 });
    const [g] = sim.snapshot().ghosts;
    expect(g?.routeId).toBe(ROUTE_ID);
    expect(g?.position[0]).toBeGreaterThan(64);
    expect(sim.snapshot().timer?.kind).toBe('route');
  });
});

/** Adds a timed route on a new spline to the fixture level. */
function addRoute(level: Level, id: string, kind: 'time-trial' | 'speedrun', points: [number, number, number][]): void {
  level.splines.push({ id: `${id}-spline`, points, closed: false });
  level.routes.push({ id, kind, splineId: `${id}-spline`, parSeconds: 30, hints: [] });
}

describe('route timing', () => {
  const baseline = runAutopilot(fixtureSim().sim, ROUTE_ID, { maxSeconds: 60 }).seconds;

  it('times routes that share a start, and ignores foreign gates mid-run', () => {
    const { sim, events } = fixtureSim({}, (level) => {
      addRoute(level, 'short-trial', 'time-trial', [
        [64, 8, 0],
        [1100, 8, 0],
      ]);
      addRoute(level, 'mid-trial', 'speedrun', [
        [2300, 8, 0],
        [4200, -504, 0],
      ]);
    });
    expect(runAutopilot(sim, ROUTE_ID, { maxSeconds: 60 }).seconds).toBe(baseline);
    const finished = ofType(events, 'route/finished').map((e) => e.routeId);
    expect(finished).toEqual(expect.arrayContaining(['short-trial', 'mid-trial', ROUTE_ID]));
    expect(ofType(events, 'route/started').filter((e) => e.routeId === ROUTE_ID)).toHaveLength(1);
  });

  it('does not finish a loop route until the player came back', () => {
    const { sim, events } = fixtureSim({}, (level) =>
      addRoute(level, 'loop-trial', 'time-trial', [
        [64, 8, 0],
        [900, 8, 0],
        [64, 8, 0],
      ]),
    );
    const loopFinishes = (): number => ofType(events, 'route/finished').filter((e) => e.routeId === 'loop-trial').length;
    stepFor(sim, 3, frame({ forward: true, yaw: -90 }));
    expect(loopFinishes()).toBe(0);
    let ticks = 0;
    while (loopFinishes() === 0 && ticks++ < 8 * 64) sim.step(frame({ forward: true, yaw: 90 }));
    expect(loopFinishes()).toBe(1);
  });

  it('never gate-times delivery routes', () => {
    const { sim, events } = fixtureSim();
    runAutopilot(sim, ROUTE_ID, { maxSeconds: 60 });
    expect(ofType(events, 'route/started').map((e) => e.routeId)).toEqual([ROUTE_ID]);
  });

  it('throws when a delivery has no delivery route for its par', () => {
    const level = loadFixtureCourse();
    level.routes = level.routes.filter((r) => r.kind !== 'delivery');
    expect(() => new GameSim(level, fixtureSim().sim.bus)).toThrow(/delivery "parcel"/);
  });

  it('keeps counting route time on a respawn tick', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-floor-2' }, (level) =>
      addRoute(level, 'pit-trial', 'time-trial', [
        [2000, 8, 0],
        [5000, -184, 0],
      ]),
    );
    let before = 0;
    let ticks = 0;
    // Run through the start gate and off floor 2 into the water pit, which respawns outside the gate.
    while (ofType(events, 'player/respawned').length === 0 && ticks++ < 10 * 64) {
      before = sim.snapshot().timer?.seconds ?? 0;
      sim.step(frame({ forward: true, yaw: -90 }));
    }
    expect(before).toBeGreaterThan(0);
    expect(sim.snapshot().timer?.seconds).toBeCloseTo(before + 1 / 64, 9);
  });
});

describe('FixedStepLoop', () => {
  it('steps whole ticks and returns the leftover as alpha', () => {
    const loop = new FixedStepLoop(1 / 64, 8);
    let ticks = 0;
    const alpha = loop.advance(2.5 / 64, () => ticks++);
    expect(ticks).toBe(2);
    expect(alpha).toBeCloseTo(0.5);
  });

  it('caps ticks per frame and drops the backlog', () => {
    const loop = new FixedStepLoop(1 / 64, 8);
    let ticks = 0;
    const alpha = loop.advance(1, () => ticks++);
    expect(ticks).toBe(8);
    expect(alpha).toBeGreaterThanOrEqual(0);
    expect(alpha).toBeLessThan(1);
    ticks = 0;
    loop.advance(1 / 64, () => ticks++);
    expect(ticks).toBeLessThanOrEqual(2);
  });
});
