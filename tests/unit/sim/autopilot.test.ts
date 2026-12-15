import { describe, expect, it } from 'vitest';
import { createAutopilot, runAutopilot } from '../../../src/lib/sim';
import { fixtureSim, ofType } from './helpers';

const ROUTE_ID = 'fixture-fast-line';

describe('autopilot on the fixture course', () => {
  const { sim, events } = fixtureSim();
  const par = sim.level.routes.find((r) => r.id === ROUTE_ID)?.parSeconds ?? 0;
  const result = runAutopilot(sim, ROUTE_ID, { maxSeconds: 60 });

  it('finishes the fast line under par through real physics', () => {
    expect(result.finished, result.log.join('\n')).toBe(true);
    expect(result.seconds).toBeLessThan(par);
    expect(result.maxSpeed).toBeGreaterThan(500);
    expect(ofType(events, 'player/respawned')).toHaveLength(0);
  });

  it('surfs, bhops, crouch-jumps and climbs on the way', () => {
    expect(ofType(events, 'player/surf-start').length).toBeGreaterThan(0);
    expect(ofType(events, 'player/jumped').length).toBeGreaterThan(10);
    expect(result.log.some((l) => l.includes('hint crouch-jump@6'))).toBe(true);
    expect(sim.snapshot().player.position[1]).toBeGreaterThan(-200);
  });

  it('emits a timed orb delivery and finds the fish', () => {
    expect(ofType(events, 'orb/picked-up')).toEqual([{ type: 'orb/picked-up', deliveryId: 'parcel' }]);
    const [delivered] = ofType(events, 'orb/delivered');
    expect(delivered?.deliveryId).toBe('parcel');
    expect(delivered?.seconds).toBeGreaterThan(5);
    expect(ofType(events, 'collectible/found')).toEqual([{ type: 'collectible/found', kind: 'fish', itemId: 'glass-guppy' }]);
    expect(sim.snapshot().collected.has('fish-deck')).toBe(true);
  });

  it('reaches checkpoints and event triggers', () => {
    expect(ofType(events, 'checkpoint/reached').map((e) => e.checkpointId)).toEqual(['cp-floor-2', 'cp-ledge']);
    expect(ofType(events, 'trigger/entered')).toEqual([{ type: 'trigger/entered', triggerId: 'deck-sign', event: 'deck-reached' }]);
  });

  it('reports the finish time in route/finished', () => {
    const [finished] = ofType(events, 'route/finished');
    expect(finished).toEqual({ type: 'route/finished', routeId: ROUTE_ID, seconds: result.seconds, beatGhost: null });
  });

  it('throws on an unknown route', () => {
    expect(() => runAutopilot(sim, 'nope')).toThrow(/unknown route/);
  });

  it('throws on a hint past the last spline point', () => {
    const { sim: bad } = fixtureSim({}, (level) => {
      level.routes[0]?.hints.push({ at: 12, action: 'jump' });
    });
    expect(() => createAutopilot(bad, ROUTE_ID)).toThrow(/jump@12 is past the last spline point \(11\)/);
  });
});
