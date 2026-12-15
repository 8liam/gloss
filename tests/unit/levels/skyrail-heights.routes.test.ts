import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT_FRAME, EventBus, PHYSICS_TICK_HZ, type GameEvent, type Vec3Tuple } from '../../../src/lib/contracts';
import { Autopilot, createAutopilot, GameSim, runAutopilot } from '../../../src/lib/sim';
import { getLevel } from '../../../src/levels/registry';
import { DASH_MAGLEV_GHOST_SECONDS } from '../../../src/levels/skyrail-heights/skyrail-heights.config';

/**
 * Skyrail Heights lines through the real sim: the fast line, every time
 * trial and every delivery under par, beatGhost against Dash's time, the fast line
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

  it('fires sh-arrival at the end of the fast line, before the finish, and repaints the flattened roofs past 75%', () => {
    const { sim, events } = newSim();
    runAutopilot(sim, 'sh-bubble-trail', { maxSeconds: MAX_SECONDS });
    expect(ofType(events, 'trigger/entered').map((e) => e.triggerId)).toContain('sh-arrival');
    // main-skyrail-run takes its objectives in order: reach sh-arrival, then finish the route.
    const arrival = events.findIndex((e) => e.type === 'trigger/entered' && e.triggerId === 'sh-arrival');
    const lastCheckpoint = events.findIndex((e) => e.type === 'checkpoint/reached' && e.checkpointId === 'cp-turbine-plaza');
    const finish = events.findIndex((e) => e.type === 'route/finished' && e.routeId === 'sh-bubble-trail');
    expect(lastCheckpoint).toBeGreaterThanOrEqual(0);
    expect(arrival).toBeGreaterThan(lastCheckpoint);
    expect(arrival).toBeLessThan(finish);
    // At speed the line stays clear of every Flattener.
    expect(ofType(events, 'flattener/touched')).toHaveLength(0);
    expect(sim.glossField.restoredPercent).toBeGreaterThanOrEqual(75);
    expect(ofType(events, 'area/exited')).toHaveLength(0);
    expect(ofType(events, 'collectible/found')).toHaveLength(0);
    expect(ofType(events, 'orb/picked-up')).toHaveLength(0);
  });

  it('reports beatGhost against a ghost labelled with Dash\'s time, which is tighter than the quest par', () => {
    // No Dash ghost ships yet (there is no ghost store): the autopilot's own run, relabelled 9s, stands in for it.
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
  const KOI_TRIGGER = 'sh-gradient-koi-ledge';
  /** Probe starts round the koi towers: plaza lobe and south edge, relay roofs 2 and 3, sprint tower top, farm edge. */
  const KOI_PROBES: readonly Vec3Tuple[] = [
    [11160, 1032, -1130],
    [11400, 1032, -1050],
    [11800, 1032, -1000],
    [11450, 872, -1400],
    [11900, 872, -1600],
    [11700, 712, -1900],
    [9700, 1352, -1200],
    [10900, 1160, -480],
  ];
  const KOI_PROBE_SPEEDS = [300, 500, 700] as const;
  const KOI_PROBE_YAW_STEP = 10;

  it('keeps the koi deck out of reach of any straight jump, at any speed', () => {
    // No strafing: hold forward and jump with the velocity set along the view, so the only
    // way to bend is a wall. Sliding along the towers' south face carries Wren west, never north.
    const probeLevel = structuredClone(level);
    KOI_PROBES.forEach((position, i) => probeLevel.entities.push({ type: 'checkpoint', id: `koi-probe-${i}`, position, yaw: 0, radius: 1 }));
    const hits: string[] = [];
    KOI_PROBES.forEach((_, i) => {
      for (let yaw = 0; yaw < 360; yaw += KOI_PROBE_YAW_STEP) {
        for (const speed of KOI_PROBE_SPEEDS) {
          const bus = new EventBus();
          let hit = false;
          let respawned = false;
          bus.onAny((e) => {
            if (e.type === 'trigger/entered' && e.triggerId === KOI_TRIGGER) hit = true;
            if (e.type === 'player/respawned') respawned = true;
          });
          const sim = new GameSim(probeLevel, bus, { checkpointId: `koi-probe-${i}` });
          const rad = (yaw * Math.PI) / 180;
          sim.player.velocity.x = -Math.sin(rad) * speed;
          sim.player.velocity.z = -Math.cos(rad) * speed;
          const frame = { ...EMPTY_INPUT_FRAME, yaw, forward: true, jump: true };
          for (let t = 0; t < 6 * PHYSICS_TICK_HZ && !hit && !respawned; t++) sim.step(frame);
          if (hit) hits.push(`probe ${i} yaw ${yaw} speed ${speed}`);
        }
      }
    });
    expect(hits).toEqual([]);
  });

  it('lets the hooked air-strafe line from the plaza lobe reach the koi deck', () => {
    const { sim, events } = newSim('cp-koi');
    const spline = level.splines.find((s) => s.id === 'wt-koi');
    if (!spline) throw new Error('no koi spline');
    const hints = [
      { at: 0, action: 'hold-jump' as const },
      { at: 1, action: 'release-jump' as const },
      { at: 2, action: 'jump' as const },
    ];
    const pilot = new Autopilot({ id: 'koi', kind: 'time-trial', splineId: spline.id, parSeconds: 1, hints }, spline);
    pilot.resync(origin(sim));
    for (let i = 0; i < 10 * PHYSICS_TICK_HZ && !ofType(events, 'trigger/entered').some((e) => e.triggerId === KOI_TRIGGER); i++) stepPilot(sim, pilot);
    expect(ofType(events, 'trigger/entered').map((e) => e.triggerId)).toContain(KOI_TRIGGER);
    expect(ofType(events, 'player/respawned')).toHaveLength(0);
  });

  it('bends the fast line round the plaza fountain: the old straight z = 0 line is blocked', () => {
    const fastLine = level.splines.find((s) => s.id === 'fast-line');
    const fountain = level.brushes.find((b) => b.id === 'plaza-fountain');
    if (!fastLine || !fountain || fountain.kind !== 'aabb') throw new Error('no fast line or fountain');
    expect(fountain.solid).toBe(true);
    expect(fountain.min[2]).toBeLessThan(0);
    expect(fountain.max[2]).toBeGreaterThan(0);
    const beside = fastLine.points.filter((p) => p[0] >= fountain.min[0] - 64 && p[0] <= fountain.max[0] + 64);
    expect(beside.some((p) => p[2] < fountain.min[2] - 128)).toBe(true);
  });

  it('flattens a runner who stops on the maglev deck: the rail Flattener covers the line', () => {
    const { sim, events } = newSim('cp-rail-east');
    const frame = { ...EMPTY_INPUT_FRAME, yaw: sim.player.yaw };
    for (let i = 0; i < 20 * PHYSICS_TICK_HZ && ofType(events, 'flattener/touched').length === 0; i++) sim.step(frame);
    expect(ofType(events, 'flattener/touched').map((e) => e.flattenerId)).toContain('flattener-rail');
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
