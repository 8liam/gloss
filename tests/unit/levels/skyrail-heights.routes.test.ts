import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT_FRAME, EventBus, PHYSICS_TICK_HZ, type GameEvent, type Vec3Tuple } from '../../../src/lib/contracts';
import { Autopilot, createAutopilot, GameSim, runAutopilot } from '../../../src/lib/sim';
import { getLevel } from '../../../src/levels/registry';
import { DASH_MAGLEV_GHOST_SECONDS } from '../../../src/levels/skyrail-heights/skyrail-heights.config';

/**
 * Skyrail Heights lines through the real sim: the fast line, every time
 * trial and every delivery under par, the Dash ghost beaten, the fast line
 * from every checkpoint, and the skill gates holding against the wrong skill.
 */
const level = getLevel('skyrail-heights');
const MAX_SECONDS = 120;

interface Run {
  readonly sim: GameSim;
  readonly events: GameEvent[];
}

function newSim(checkpointId?: string): Run {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  return { sim: new GameSim(level, bus, checkpointId ? { checkpointId } : {}), events };
}

const ofType = <T extends GameEvent['type']>(events: readonly GameEvent[], type: T): Extract<GameEvent, { type: T }>[] =>
  events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

function par(routeId: string): number {
  const route = level.routes.find((r) => r.id === routeId);
  if (!route) throw new Error(`no route ${routeId}`);
  return route.parSeconds;
}

const report = (label: string, seconds: number, parSeconds: number): void => {
  console.info(`[skyrail-heights] ${label}: ${seconds.toFixed(2)}s (par ${parSeconds}s, ${((seconds / parSeconds) * 100).toFixed(0)}% of par)`);
};

function origin(sim: GameSim): Vec3Tuple {
  const o = sim.player.origin;
  return [o.x, o.y, o.z];
}

function stepPilot(sim: GameSim, pilot: Autopilot): void {
  sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
}

describe('skyrail-heights timed routes', () => {
  const timed: { routeId: string; checkpointId?: string }[] = [
    { routeId: 'sh-bubble-trail' },
    { routeId: 'sh-turbine-sunset-line', checkpointId: 'cp-turbine-line' },
    { routeId: 'sh-mood-meter-vents', checkpointId: 'cp-vents' },
    { routeId: 'sh-maglev-sprint', checkpointId: 'cp-sprint' },
  ];
  for (const { routeId, checkpointId } of timed) {
    it(`finishes ${routeId} under par without a respawn`, () => {
      const { sim, events } = newSim(checkpointId);
      const result = runAutopilot(sim, routeId, { maxSeconds: MAX_SECONDS });
      report(routeId, result.seconds, par(routeId));
      expect(result.finished, result.log.join('\n')).toBe(true);
      expect(result.seconds).toBeLessThan(par(routeId) * 0.75);
      expect(ofType(events, 'player/respawned'), result.log.join('\n')).toHaveLength(0);
    });
  }

  it('fires sh-arrival on the fast line and repaints the flattened roofs past 75%', () => {
    const { sim, events } = newSim();
    runAutopilot(sim, 'sh-bubble-trail', { maxSeconds: MAX_SECONDS });
    expect(ofType(events, 'trigger/entered').map((e) => e.triggerId)).toContain('sh-arrival');
    expect(sim.glossField.restoredPercent).toBeGreaterThanOrEqual(75);
    expect(ofType(events, 'area/exited')).toHaveLength(0);
    expect(ofType(events, 'collectible/found')).toHaveLength(0);
    expect(ofType(events, 'orb/picked-up')).toHaveLength(0);
  });

  it("beats Dash's maglev ghost, which is tighter than the quest par", () => {
    expect(DASH_MAGLEV_GHOST_SECONDS).toBeLessThan(par('sh-maglev-sprint'));
    const first = newSim('cp-sprint');
    runAutopilot(first.sim, 'sh-maglev-sprint', { maxSeconds: MAX_SECONDS });
    const recorded = first.sim.lastGhost;
    if (!recorded) throw new Error('no ghost recorded');
    const { sim, events } = newSim('cp-sprint');
    sim.setGhost('sh-maglev-sprint', { ...recorded, seconds: DASH_MAGLEV_GHOST_SECONDS });
    const result = runAutopilot(sim, 'sh-maglev-sprint', { maxSeconds: MAX_SECONDS });
    report('sh-maglev-sprint vs Dash ghost', result.seconds, DASH_MAGLEV_GHOST_SECONDS);
    expect(ofType(events, 'route/finished').at(-1)?.beatGhost).toBe(true);
  });
});

describe('skyrail-heights deliveries', () => {
  const deliveries = [
    { deliveryId: 'sh-rooftop-relay', checkpointId: 'cp-relay' },
    { deliveryId: 'sh-antenna-orb', checkpointId: 'cp-antenna' },
  ];
  for (const { deliveryId, checkpointId } of deliveries) {
    it(`delivers ${deliveryId} under par without a respawn`, () => {
      const { sim, events } = newSim(checkpointId);
      const pilot = createAutopilot(sim, deliveryId);
      pilot.resync(origin(sim));
      for (let tick = 0; tick < MAX_SECONDS * PHYSICS_TICK_HZ && ofType(events, 'orb/delivered').length === 0; tick++) stepPilot(sim, pilot);
      const [delivered] = ofType(events, 'orb/delivered');
      expect(delivered?.deliveryId).toBe(deliveryId);
      report(deliveryId, delivered?.seconds ?? Infinity, par(deliveryId));
      expect(delivered?.seconds ?? Infinity).toBeLessThan(par(deliveryId) * 0.75);
      expect(ofType(events, 'player/respawned')).toHaveLength(0);
    });
  }
});

describe('skyrail-heights fast line robustness', () => {
  // Joining the line at each checkpoint changes entry speed and hop phase for every section after it.
  const fastLine = level.splines.find((s) => s.id === 'fast-line');
  const route = level.routes.find((r) => r.id === 'sh-bubble-trail');
  const checkpoints = level.entities.filter((e) => e.type === 'checkpoint' && Math.abs(e.position[2]) < 1);
  for (const cp of checkpoints) {
    it(`reaches the finish from ${cp.id} without a respawn`, () => {
      if (!fastLine || !route) throw new Error('no fast line');
      const end = fastLine.points[fastLine.points.length - 1];
      if (!end) throw new Error('empty fast line');
      const { sim, events } = newSim(cp.id);
      const pilot = new Autopilot(route, fastLine);
      pilot.resync(origin(sim));
      let ticks = 0;
      while (ticks < MAX_SECONDS * PHYSICS_TICK_HZ && Math.hypot(origin(sim)[0] - end[0], origin(sim)[2] - end[2]) > 128) {
        stepPilot(sim, pilot);
        ticks++;
      }
      expect(ticks).toBeLessThan(MAX_SECONDS * PHYSICS_TICK_HZ);
      expect(ofType(events, 'player/respawned')).toHaveLength(0);
    });
  }
});

describe('skyrail-heights skill gates', () => {
  it('keeps the koi deck out of reach of a straight jump from the plaza', () => {
    // Bhop straight (no strafing) off the plaza's south-west lobe at every heading from south (yaw 0) to west (yaw 90).
    for (let yaw = 0; yaw <= 90; yaw += 10) {
      const { sim, events } = newSim('cp-koi');
      const frame = { ...EMPTY_INPUT_FRAME, yaw, forward: true, jump: true };
      for (let i = 0; i < 6 * PHYSICS_TICK_HZ; i++) sim.step(frame);
      expect(ofType(events, 'trigger/entered').some((e) => e.triggerId === 'sh-gradient-koi-ledge'), `yaw ${yaw}`).toBe(false);
    }
  });

  it('sends a walker on the mood-meter vents back: the vent Flattener outruns run speed', () => {
    const { sim, events } = newSim('cp-vents');
    const route = level.routes.find((r) => r.id === 'sh-mood-meter-vents');
    const spline = level.splines.find((s) => s.id === route?.splineId);
    if (!route || !spline) throw new Error('no vents route');
    const walker = new Autopilot({ ...route, hints: [{ at: 0, action: 'release-jump' }] }, spline);
    walker.resync(origin(sim));
    for (let i = 0; i < par(route.id) * PHYSICS_TICK_HZ; i++) stepPilot(sim, walker);
    expect(ofType(events, 'flattener/touched').some((e) => e.strike === 2)).toBe(true);
    expect(ofType(events, 'player/respawned').length).toBeGreaterThan(0);
    expect(ofType(events, 'route/finished')).toHaveLength(0);
  });
});
