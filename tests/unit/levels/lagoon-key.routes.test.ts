import { afterAll, describe, expect, it } from 'vitest';
import { EventBus, LevelSchema, PHYSICS_TICK_HZ, type EntityOf, type Level, type Vec3Tuple } from '../../../src/lib/contracts';
import { createAutopilot, GameSim, runAutopilot } from '../../../src/lib/sim';
import { level as levelInput } from '../../../src/levels/lagoon-key/lagoon-key.level';

/**
 * Lagoon Key's timed lines through the real physics: the fast line, every
 * delivery and the dune loop, each under its par. Times print at the end.
 */
const level: Level = LevelSchema.parse(levelInput);
const times: { route: string; seconds: number; par: number }[] = [];

function newSim(checkpointId?: string): { sim: GameSim; bus: EventBus } {
  const bus = new EventBus((error) => {
    throw error;
  });
  return { sim: new GameSim(level, bus, { checkpointId: checkpointId ?? null }), bus };
}

/** The checkpoint closest to a spline's first point: where a run of that spline starts. */
function startCheckpoint(splineId: string): string {
  const first = level.splines.find((s) => s.id === splineId)?.points[0];
  if (!first) throw new Error(`no spline ${splineId}`);
  const checkpoints = level.entities.filter((e): e is EntityOf<'checkpoint'> => e.type === 'checkpoint');
  const d = (p: Vec3Tuple): number => Math.hypot(p[0] - first[0], p[1] - first[1], p[2] - first[2]);
  const best = checkpoints.reduce((a, b) => (d(b.position) < d(a.position) ? b : a));
  return best.id;
}

/** Drives a delivery route's spline from its pickup checkpoint until the orb is delivered. */
function runDelivery(routeId: string, maxSeconds: number): { seconds: number | null; respawns: number; log: string[] } {
  const route = level.routes.find((r) => r.id === routeId);
  if (!route) throw new Error(`no route ${routeId}`);
  const { sim, bus } = newSim(startCheckpoint(route.splineId));
  const pilot = createAutopilot(sim, routeId);
  const log: string[] = [];
  let seconds: number | null = null;
  let respawns = 0;
  bus.onAny((e) => {
    if (e.type === 'orb/delivered' && e.deliveryId === routeId) seconds = e.seconds;
    if (e.type === 'player/respawned') respawns++;
    if (e.type.startsWith('orb/') || e.type === 'player/respawned') log.push(`t${sim.tick} ${JSON.stringify(e)}`);
  });
  const origin = (): Vec3Tuple => [sim.player.origin.x, sim.player.origin.y, sim.player.origin.z];
  pilot.resync(origin());
  for (let t = 0; t < maxSeconds * PHYSICS_TICK_HZ && seconds === null; t++) {
    sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
    for (const hint of pilot.takeFired()) log.push(`t${sim.tick} hint ${hint}`);
  }
  return { seconds, respawns, log };
}

describe('lagoon-key timed lines', () => {
  afterAll(() => {
    console.info(['lagoon-key route times (s):', ...times.map((t) => `  ${t.route}: ${t.seconds.toFixed(2)} / par ${t.par}`)].join('\n'));
  });

  it('plays the fast line under par from the spawn', () => {
    const route = level.routes.find((r) => r.kind === 'fast-line');
    if (!route) throw new Error('no fast line');
    const { sim } = newSim();
    const result = runAutopilot(sim, route.id, { maxSeconds: route.parSeconds * 2 });
    expect(result.finished, result.log.join('\n')).toBe(true);
    expect(result.log.filter((l) => l.includes('player/respawned')), result.log.join('\n')).toEqual([]);
    expect(result.log.some((l) => l.includes('hint jump@1')), 'jumps the logs').toBe(true);
    expect(result.log.some((l) => l.includes('cp-ridge-top')), 'climbs the ridge ladder').toBe(true);
    expect(result.log.some((l) => l.includes('player/surf-start')), 'surfs the dune').toBe(true);
    times.push({ route: route.id, seconds: result.seconds, par: route.parSeconds });
    expect(result.seconds).toBeLessThan(route.parSeconds);
  });

  for (const route of level.routes.filter((r) => r.kind === 'delivery')) {
    it(`delivers ${route.id} under par`, () => {
      const result = runDelivery(route.id, route.parSeconds * 2);
      expect(result.seconds, result.log.join('\n')).not.toBeNull();
      expect(result.respawns, result.log.join('\n')).toBe(0);
      const seconds = result.seconds ?? Infinity;
      times.push({ route: route.id, seconds, par: route.parSeconds });
      expect(seconds).toBeLessThan(route.parSeconds);
    });
  }

  for (const route of level.routes.filter((r) => r.kind === 'time-trial')) {
    it(`runs the ${route.id} time trial under par`, () => {
      const { sim } = newSim(startCheckpoint(route.splineId));
      const result = runAutopilot(sim, route.id, { maxSeconds: route.parSeconds * 2 });
      expect(result.finished, result.log.join('\n')).toBe(true);
      expect(result.log.filter((l) => l.includes('player/respawned')), result.log.join('\n')).toEqual([]);
      times.push({ route: route.id, seconds: result.seconds, par: route.parSeconds });
      expect(result.seconds).toBeLessThan(route.parSeconds);
    });
  }
});
