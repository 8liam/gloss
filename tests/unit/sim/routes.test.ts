import { describe, expect, it } from 'vitest';
import { deserializeGhost, FixedStepLoop, runAutopilot, serializeGhost, type Ghost } from '../../../src/lib/sim';
import { GHOST_POSITION_SCALE, GHOST_YAW_SCALE } from '../../../src/lib/sim/routes/routes.config';
import { fixtureSim, ofType } from './helpers';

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
