import { EventBus, type Level } from '../../contracts';
import { GameSim, runAutopilot, type Ghost } from '../../sim';
import { GHOST_FRAME_STRIDE } from '../../sim/routes/routes.config';
import { wrapDegrees, yawFacing } from '../../../utils/math/angles';
import { lerp } from '../../../utils/math/scalar';
import type { DashGhostGenerator, DashGhostSource, WarnLogger } from '../game.types';
import { DASH_GHOST } from './ghosts.config';

/**
 * Resample a ghost to `scale` times its length. Positions interpolate
 * linearly, yaw along the short way round. Pure: the input is not touched.
 */
export function stretchGhost(ghost: Ghost, scale: number): Ghost {
  const count = ghost.frames.length / GHOST_FRAME_STRIDE;
  const out = Math.max(1, Math.round(count * scale));
  const frames = new Float32Array(out * GHOST_FRAME_STRIDE);
  const src = ghost.frames;
  const at = (frame: number, channel: number): number => src[Math.min(frame, count - 1) * GHOST_FRAME_STRIDE + channel] ?? 0;
  for (let j = 0; j < out; j++) {
    const t = j / scale;
    const i0 = Math.floor(t);
    const f = t - i0;
    const o = j * GHOST_FRAME_STRIDE;
    for (let c = 0; c < 3; c++) frames[o + c] = lerp(at(i0, c), at(i0 + 1, c), f);
    const yaw0 = at(i0, 3);
    frames[o + 3] = yaw0 + wrapDegrees(at(i0 + 1, 3) - yaw0) * f;
  }
  return { routeId: ghost.routeId, tickRate: ghost.tickRate, seconds: ghost.seconds * scale, frames };
}

/** A copy of the level whose spawn stands on the route's first spline point, facing the second. */
function levelStartingAt(level: Level, routeId: string): Level | null {
  const route = level.routes.find((r) => r.id === routeId);
  const points = level.splines.find((s) => s.id === route?.splineId)?.points;
  const start = points?.[0];
  const next = points?.[1];
  if (!start || !next) return null;
  const yaw = yawFacing(next[0] - start[0], next[2] - start[2]);
  return {
    ...level,
    entities: level.entities.map((e) => (e.type === 'spawn' ? { ...e, position: [start[0], start[1], start[2]], yaw } : e)),
  };
}

/** Default logger for ghost warnings. */
export const consoleWarn: WarnLogger = (message) => console.warn(message);

/**
 * Dash's ghost for a route: the autopilot runs the route in a scratch sim on
 * its own bus (so the story never sees it), and the recording plays back at
 * DASH_GHOST.timeScale. Deterministic for a given level. Null when the
 * autopilot cannot finish the route; `warn` then says why.
 *
 * Limit: Dash always starts standing still on the route's first spline
 * point, facing the second. A route whose real start needs momentum (a
 * run-up, a drop-in, a surf entry from elsewhere) can fail here or give a
 * slow ghost even though a player reaching the start gate at speed finishes
 * fine. Such a route needs its spline to begin at the run-up.
 */
export function generateDashGhost(level: Level, routeId: string, warn: WarnLogger = consoleWarn): Ghost | null {
  const where = `Dash ghost ${level.id}/${routeId}`;
  const route = level.routes.find((r) => r.id === routeId);
  if (!route) {
    warn(`${where}: no such route`);
    return null;
  }
  const scratch = levelStartingAt(level, routeId);
  if (!scratch) {
    warn(`${where}: spline "${route.splineId}" needs at least two points`);
    return null;
  }
  const sim = new GameSim(scratch, new EventBus());
  const maxSeconds = Math.max(DASH_GHOST.minMaxSeconds, route.parSeconds * DASH_GHOST.maxParMultiple);
  const result = runAutopilot(sim, routeId, { maxSeconds });
  const ghost = sim.lastGhost;
  if (!result.finished || !ghost || ghost.routeId !== routeId) {
    warn(`${where}: the autopilot did not finish within ${maxSeconds}s from the route's first spline point; racing without Dash`);
    return null;
  }
  return stretchGhost(ghost, DASH_GHOST.timeScale);
}

/** A Dash ghost source with its own cache, keyed by level object and route id. Failures go to `warn` once per route. */
export function createDashGhostSource(generate: DashGhostGenerator = generateDashGhost, warn: WarnLogger = consoleWarn): DashGhostSource {
  const cache = new WeakMap<Level, Map<string, Ghost | null>>();
  return (level, routeId) => {
    let byRoute = cache.get(level);
    if (!byRoute) {
      byRoute = new Map();
      cache.set(level, byRoute);
    }
    if (!byRoute.has(routeId)) byRoute.set(routeId, generate(level, routeId, warn));
    return byRoute.get(routeId) ?? null;
  };
}

/** Shared default: every session in the process reuses Dash's ghosts. */
export const sharedDashGhosts: DashGhostSource = createDashGhostSource();
