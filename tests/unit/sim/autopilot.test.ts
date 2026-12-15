import { describe, expect, it } from 'vitest';
import { Autopilot, createAutopilot, runAutopilot, type AutopilotView } from '../../../src/lib/sim';
import type { Vec3Tuple } from '../../../src/lib/contracts';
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

describe('autopilot details', () => {
  it('reports a surf normal only while the controller is on a surf plane', () => {
    const { sim } = fixtureSim();
    const pilot = createAutopilot(sim, ROUTE_ID);
    let surfTicks = 0;
    for (let i = 0; i < 12 * 64; i++) {
      const normal = sim.surfNormal();
      if (normal) surfTicks++;
      if (!sim.player.surfing) expect(normal).toBeNull();
      sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: normal, ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
    }
    expect(surfTicks).toBeGreaterThan(0);
  });

  it('stops facing the ladder once the climb is done, and does not regrab it', () => {
    const { sim } = fixtureSim();
    // Up a ladder on the +X wall (facing -X), then off to the side (+Z) at the top.
    const route = { id: 'side-exit', kind: 'time-trial' as const, splineId: 'side-exit', parSeconds: 10, hints: [] };
    const spline = {
      id: 'side-exit',
      closed: false,
      points: [
        [0, 0, 0],
        [0, 400, 0],
        [0, 400, 300],
      ] satisfies Vec3Tuple[],
    };
    const view = (position: Vec3Tuple): AutopilotView => {
      const snapshot = sim.snapshot();
      return {
        snapshot: { ...snapshot, player: { ...snapshot.player, position, speed: 0, onGround: false } },
        surfNormal: null,
        ladderFacing: [-1, 0, 0],
        ladderTop: 400,
      };
    };
    // Facing the wall: +X.
    const wallYaw = -90;
    const low = new Autopilot(route, spline);
    low.resync([0, 20, 0]);
    expect(low.next(view([0, 20, 0])).yaw).toBe(wallYaw);

    const top = new Autopilot(route, spline);
    top.resync([0, 350, 0]);
    expect(top.next(view([0, 350, 0])).yaw).not.toBe(wallYaw);
    expect(top.next(view([0, 350, 0])).yaw).not.toBe(wallYaw);
  });
});

