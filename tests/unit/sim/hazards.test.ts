import { describe, expect, it } from 'vitest';
import { FLATTENER } from '../../../src/lib/sim/flatteners/flatteners.config';
import { createAutopilot } from '../../../src/lib/sim';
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
    expect(sim.snapshot().strikes).toBe(2);
    stepFor(sim, FLATTENER.sentBackDisplay + 0.1, idle);
    expect(sim.snapshot().strikes).toBe(0);
  });

  it('never strike a player behind walls', () => {
    const common = { material: 'concrete' as const, solid: true, tags: [] as string[] };
    const { sim, events } = fixtureSim({ checkpointId: 'cp-yard' }, (level) => {
      // A closed hut around cp-yard (800, 8, 900); the patrol loop circles outside it.
      level.brushes.push(
        { kind: 'aabb', min: [700, 0, 850], max: [716, 200, 950], ...common },
        { kind: 'aabb', min: [884, 0, 850], max: [900, 200, 950], ...common },
        { kind: 'aabb', min: [700, 0, 850], max: [900, 200, 866], ...common },
        { kind: 'aabb', min: [700, 0, 934], max: [900, 200, 950], ...common },
        { kind: 'aabb', min: [700, 200, 850], max: [900, 216, 950], ...common },
      );
    });
    stepFor(sim, 10, frame({ yaw: -90 }));
    expect(ofType(events, 'flattener/hunting')).toHaveLength(0);
    expect(ofType(events, 'flattener/touched')).toHaveLength(0);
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

  it('drops a carried orb on respawn: timer stops, pickup shows again', () => {
    const { sim, events } = fixtureSim();
    const pilot = createAutopilot(sim, 'fixture-fast-line');
    let ticks = 0;
    while (ofType(events, 'orb/picked-up').length === 0 && ticks++ < 10 * 64)
      sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: null, ladderFacing: null, ladderTop: null }));
    expect(sim.snapshot().carryingOrb).toBe('parcel');
    expect(sim.snapshot().timer).toMatchObject({ kind: 'delivery', parSeconds: 18 });
    const carried = sim.snapshot().collected;
    expect(carried.has('orb-start')).toBe(true);
    sim.respawn();
    const after = sim.snapshot();
    expect(after.carryingOrb).toBeNull();
    expect(after.timer?.kind).not.toBe('delivery');
    expect(after.collected.has('orb-start')).toBe(false);
    // The old snapshot's set is untouched; a new set replaced it.
    expect(carried.has('orb-start')).toBe(true);
  });

  it('reuses the collected set between snapshots until it changes', () => {
    const { sim } = fixtureSim();
    const first = sim.snapshot().collected;
    sim.step(frame({ yaw: -90 }));
    expect(sim.snapshot().collected).toBe(first);
  });

  it('does not refire a trigger the player respawns inside', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-deck' });
    stepFor(sim, 0.2, frame({ yaw: -90 }));
    expect(ofType(events, 'trigger/entered')).toHaveLength(1);
    sim.respawn();
    stepFor(sim, 0.5, frame({ yaw: -90 }));
    expect(ofType(events, 'trigger/entered')).toHaveLength(1);
  });

  it('only moves the checkpoint forward in entity order', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-yard' }, (level) => {
      level.entities.splice(1, 0, { type: 'checkpoint', id: 'cp-early', position: [800, 8, 600], yaw: 0, radius: 64 });
    });
    // Yaw 0 runs toward -Z, across cp-early.
    stepFor(sim, 1.5, frame({ forward: true, yaw: 0 }));
    expect(sim.snapshot().player.position[2]).toBeLessThan(600);
    expect(ofType(events, 'checkpoint/reached')).toHaveLength(0);
    expect(sim.checkpointId).toBe('cp-yard');
  });

  it('respawns on request at the current checkpoint', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-floor-2' });
    sim.respawn();
    expect(sim.checkpointId).toBe('cp-floor-2');
    expect(ofType(events, 'player/respawned')).toEqual([{ type: 'player/respawned', checkpointId: 'cp-floor-2' }]);
  });
});

describe('deck events', () => {
  it('emits area/exited when the player walks into the area-exit trigger', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-deck' });
    let ticks = 0;
    while (ofType(events, 'area/exited').length === 0 && ticks++ < 8 * 64) sim.step(frame({ forward: true, yaw: -90 }));
    expect(ofType(events, 'area/exited')).toEqual([{ type: 'area/exited', area: 'lagoon-key', target: 'aquarium-plaza' }]);
  });

  it('emits interact once per press inside the radius', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-deck' });
    stepFor(sim, 0.2, frame({ yaw: -90 }));
    stepFor(sim, 0.5, frame({ yaw: -90, interact: true }));
    expect(ofType(events, 'interact')).toEqual([{ type: 'interact', entityId: 'deck-kiosk', event: 'kiosk-used' }]);
    sim.step(frame({ yaw: -90 }));
    sim.step(frame({ yaw: -90, interact: true }));
    expect(ofType(events, 'interact')).toHaveLength(2);
  });

  it('ignores interact out of range', () => {
    const { sim, events } = fixtureSim({ checkpointId: 'cp-ledge' });
    stepFor(sim, 0.2, frame({ yaw: -90, interact: true }));
    expect(ofType(events, 'interact')).toHaveLength(0);
  });
});
