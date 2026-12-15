import { describe, expect, it } from 'vitest';
import { FLATTENER } from '../../../src/lib/sim/flatteners/flatteners.config';
import { fixtureSim, frame, ofType, stepFor } from './helpers';

describe('flatteners', () => {
  it('hunt a nearby player, strike once, then send them back on the second touch', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-yard' });
    const idle = frame({ yaw: -90 });
    stepFor(sim, 0.5, idle);
    expect(ofType(events, 'flattener/hunting')).toEqual([{ type: 'flattener/hunting', flattenerId: 'flat-yard' }]);
    expect(sim.snapshot().flatteners[0]?.hunting).toBe(true);

    let ticks = 0;
    while (ofType(events, 'flattener/touched').length === 0 && ticks++ < 10 * 64) sim.step(idle);
    expect(ofType(events, 'flattener/touched')).toEqual([{ type: 'flattener/touched', flattenerId: 'flat-yard', strike: 1 }]);
    expect(sim.snapshot().strikes).toBe(1);

    stepFor(sim, FLATTENER.touchCooldown + 0.1, idle);
    expect(ofType(events, 'flattener/touched').map((e) => e.strike)).toEqual([1, 2]);
    expect(ofType(events, 'player/respawned')).toEqual([{ type: 'player/respawned', checkpointId: 'cp-yard' }]);
    expect(sim.snapshot().strikes).toBe(0);
  });

  it('lose a player who outruns them', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-yard' });
    stepFor(sim, 0.2, frame({ yaw: -90 }));
    // Run back toward the route, away from the yard, faster than the Flattener flies.
    stepFor(sim, 4, frame({ forward: true, yaw: 0 }));
    expect(ofType(events, 'flattener/lost')).toEqual([{ type: 'flattener/lost', flattenerId: 'flat-yard' }]);
    expect(ofType(events, 'flattener/touched')).toHaveLength(0);
  });
});

describe('respawns', () => {
  it('respawns below the kill plane at the last checkpoint', () => {
    const { sim, events } = fixtureSim();
    // Back off the start floor's -X edge into the void.
    let ticks = 0;
    while (ofType(events, 'player/respawned').length === 0 && ticks++ < 6 * 64) sim.step(frame({ back: true, yaw: -90 }));
    expect(ofType(events, 'player/respawned')).toEqual([{ type: 'player/respawned', checkpointId: 'spawn' }]);
    expect(ofType(events, 'trigger/entered')).toHaveLength(0);
    expect(sim.snapshot().player.position).toEqual([64, 8, 0]);
  });

  it('respawns in a water trigger at its checkpoint', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-floor-2' });
    // Run off the end of floor 2 into the pit, without surfing.
    stepFor(sim, 8, frame({ forward: true, yaw: -90 }));
    expect(ofType(events, 'player/respawned')[0]).toEqual({ type: 'player/respawned', checkpointId: 'cp-floor-2' });
  });

  it('respawns on request at the current checkpoint', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-floor-2' });
    sim.respawn();
    expect(sim.checkpointId).toBe('cp-floor-2');
    expect(ofType(events, 'player/respawned')).toEqual([{ type: 'player/respawned', checkpointId: 'cp-floor-2' }]);
  });
});
