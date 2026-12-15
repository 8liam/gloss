import { PHYSICS_TICK_HZ, type GameEvent } from '../../contracts';
import type { GameSim } from '../game-sim';
import { Autopilot } from './autopilot';
import { AUTOPILOT } from './autopilot.config';
import type { AutopilotOptions, AutopilotResult } from './autopilot.types';

const LOGGED_EVENTS = new Set<GameEvent['type']>([
  'route/started',
  'route/finished',
  'player/respawned',
  'player/surf-start',
  'player/surf-end',
  'checkpoint/reached',
  'flattener/touched',
  'orb/picked-up',
  'orb/delivered',
  'collectible/found',
  'area/restored',
]);

/** Builds an Autopilot for a route of the sim's level. Throws on an unknown route. */
export function createAutopilot(sim: GameSim, routeId: string): Autopilot {
  const route = sim.level.routes.find((r) => r.id === routeId);
  if (!route) throw new Error(`unknown route "${routeId}"`);
  const spline = sim.level.splines.find((s) => s.id === route.splineId);
  if (!spline) throw new Error(`route "${routeId}" has unknown spline "${route.splineId}"`);
  for (const h of route.hints) {
    if (h.at >= spline.points.length)
      throw new Error(`route "${routeId}" hint ${h.action}@${h.at} is past the last spline point (${spline.points.length - 1})`);
  }
  return new Autopilot(route, spline);
}

/** Plays a route through the real sim until route/finished or maxSeconds. */
export function runAutopilot(sim: GameSim, routeId: string, options: AutopilotOptions = {}): AutopilotResult {
  const pilot = createAutopilot(sim, routeId);
  const maxTicks = Math.ceil((options.maxSeconds ?? AUTOPILOT.defaultMaxSeconds) * PHYSICS_TICK_HZ);
  const log: string[] = [];
  let finishedSeconds: number | null = null;
  let respawned = false;
  let maxSpeed = 0;

  const off = sim.bus.onAny((event) => {
    if (LOGGED_EVENTS.has(event.type)) log.push(`t${sim.tick} ${JSON.stringify(event)}`);
    if (event.type === 'player/respawned') respawned = true;
    if (event.type === 'route/finished' && event.routeId === routeId) finishedSeconds = event.seconds;
  });

  const origin = (): [number, number, number] => [sim.player.origin.x, sim.player.origin.y, sim.player.origin.z];
  pilot.resync(origin());
  let ticks = 0;
  try {
    while (ticks < maxTicks && finishedSeconds === null) {
      const snapshot = sim.snapshot();
      maxSpeed = Math.max(maxSpeed, snapshot.player.speed);
      sim.step(pilot.next({ snapshot, surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
      for (const hint of pilot.takeFired()) log.push(`t${sim.tick} hint ${hint}`);
      if (respawned) {
        respawned = false;
        pilot.resync(origin());
      }
      ticks++;
    }
  } finally {
    off();
  }
  return { finished: finishedSeconds !== null, seconds: finishedSeconds ?? ticks / PHYSICS_TICK_HZ, maxSpeed, log };
}
