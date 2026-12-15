import type { GameEvent, LevelRoute, LevelSpline, Vec3Tuple } from '../../contracts';
import { distanceXZ, type Tuple3 } from '../../../utils/math/tuple';
import { GhostPlayer, GhostRecorder, type Ghost } from './ghost';
import {
  ROUTE_FINISH_RADIUS,
  ROUTE_GATE_HALF_HEIGHT,
  ROUTE_RESTART_DISTANCE,
  ROUTE_START_RADIUS,
  TIMED_ROUTE_KINDS,
} from './routes.config';

function inGate(p: Tuple3, gate: Tuple3, radius: number): boolean {
  return distanceXZ(p, gate) <= radius && Math.abs(p[1] - gate[1]) <= ROUTE_GATE_HALF_HEIGHT;
}

const isTimed = (kind: LevelRoute['kind']): boolean => (TIMED_ROUTE_KINDS as readonly string[]).includes(kind);

interface RouteGates {
  readonly route: LevelRoute;
  readonly start: Vec3Tuple;
  readonly finish: Vec3Tuple;
}

interface ActiveRun {
  readonly gates: RouteGates;
  ticks: number;
  /** True until the player first leaves the start gate. */
  inStart: boolean;
  /** True once the player got ROUTE_RESTART_DISTANCE from the start. */
  farFromStart: boolean;
  /** Order the run started in, so `timer` can show the newest. */
  readonly serial: number;
  readonly recorder: GhostRecorder;
}

export type RouteEvent = Extract<GameEvent, { type: 'route/started' | 'route/finished' }>;

/**
 * Route timing for speedrun, time-trial and fast-line routes. Each route
 * keeps its own run, so several can be timed at once and one route's gates
 * never touch another's run. Standing in a start gate keeps the timer at 0;
 * it runs from the moment the player leaves. Reaching the finish gate (after
 * getting ROUTE_RESTART_DISTANCE from the start) ends the run and leaves the
 * recorded ghost in `lastGhost` for the caller to store.
 */
export class RouteTracker {
  private readonly gates: RouteGates[];
  private readonly runs = new Map<string, ActiveRun>();
  private readonly ghostPlayers = new Map<string, GhostPlayer>();
  private serial = 0;
  lastGhost: Ghost | null = null;

  constructor(routes: readonly LevelRoute[], splines: readonly LevelSpline[], private readonly tickRate: number) {
    this.gates = routes.flatMap((route) => {
      if (!isTimed(route.kind)) return [];
      const points = splines.find((s) => s.id === route.splineId)?.points;
      const start = points?.[0];
      const finish = points?.[points.length - 1];
      return start && finish ? [{ route, start, finish }] : [];
    });
  }

  /** Race against this ghost on its route. Pass null to stop racing it. */
  setGhost(routeId: string, ghost: Ghost | null): void {
    if (ghost) this.ghostPlayers.set(routeId, new GhostPlayer(ghost));
    else this.ghostPlayers.delete(routeId);
  }

  get activeGhosts(): readonly GhostPlayer[] {
    return [...this.ghostPlayers.values()].filter((g) => this.runs.has(g.ghost.routeId));
  }

  /** The newest running route's timer, or null. */
  get timer(): { id: string; seconds: number; parSeconds: number } | null {
    let newest: ActiveRun | null = null;
    for (const run of this.runs.values()) if (!newest || run.serial > newest.serial) newest = run;
    if (!newest) return null;
    return { id: newest.gates.route.id, seconds: newest.ticks / this.tickRate, parSeconds: newest.gates.route.parSeconds };
  }

  update(position: Vec3Tuple, yaw: number): RouteEvent[] {
    const events: RouteEvent[] = [];
    for (const gates of this.gates) {
      const event = this.updateRoute(gates, position, yaw);
      if (event) events.push(event);
    }
    return events;
  }

  private updateRoute(gates: RouteGates, position: Vec3Tuple, yaw: number): RouteEvent | null {
    const id = gates.route.id;
    const run = this.runs.get(id);

    if (run && !run.inStart && run.farFromStart && inGate(position, gates.finish, ROUTE_FINISH_RADIUS)) {
      run.ticks++;
      run.recorder.record(position, yaw);
      const seconds = run.ticks / this.tickRate;
      const ghost = this.ghostPlayers.get(id);
      const beatGhost = ghost ? seconds < ghost.ghost.seconds : null;
      this.lastGhost = run.recorder.finish(seconds, this.tickRate);
      this.runs.delete(id);
      return { type: 'route/finished', routeId: id, seconds, beatGhost };
    }

    const inStart = inGate(position, gates.start, ROUTE_START_RADIUS);
    let event: RouteEvent | null = null;
    if (inStart && (!run || run.farFromStart)) {
      this.runs.set(id, { gates, ticks: 0, inStart: true, farFromStart: false, serial: ++this.serial, recorder: new GhostRecorder(id) });
      event = { type: 'route/started', routeId: id, ghost: this.ghostPlayers.has(id) };
    }

    const active = this.runs.get(id);
    if (!active) return event;
    if (active.inStart) {
      if (inStart) {
        this.ghostPlayers.get(id)?.restart();
        return event;
      }
      active.inStart = false;
    }
    active.ticks++;
    if (distanceXZ(position, gates.start) >= ROUTE_RESTART_DISTANCE) active.farFromStart = true;
    active.recorder.record(position, yaw);
    this.ghostPlayers.get(id)?.advance();
    return event;
  }
}
