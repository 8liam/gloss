import type { GameEvent, LevelRoute, LevelSpline, Vec3Tuple } from '../../contracts';
import { distanceXZ, type Tuple3 } from '../../../utils/math/tuple';
import { GhostPlayer, GhostRecorder, type Ghost } from './ghost';
import { ROUTE_FINISH_RADIUS, ROUTE_GATE_HALF_HEIGHT, ROUTE_RESTART_DISTANCE, ROUTE_START_RADIUS } from './routes.config';

function inGate(p: Tuple3, gate: Tuple3, radius: number): boolean {
  return distanceXZ(p, gate) <= radius && Math.abs(p[1] - gate[1]) <= ROUTE_GATE_HALF_HEIGHT;
}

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
  readonly recorder: GhostRecorder;
}

export type RouteEvent = Extract<GameEvent, { type: 'route/started' | 'route/finished' }>;

/**
 * Route timing. Standing in a start gate keeps the timer at 0; it runs from
 * the moment the player leaves. Reaching the finish gate ends the run and
 * leaves the recorded ghost in `lastGhost` for the caller to store.
 */
export class RouteTracker {
  private readonly gates: RouteGates[];
  private run: ActiveRun | null = null;
  private readonly ghostPlayers = new Map<string, GhostPlayer>();
  lastGhost: Ghost | null = null;

  constructor(routes: readonly LevelRoute[], splines: readonly LevelSpline[], private readonly tickRate: number) {
    this.gates = routes.flatMap((route) => {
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
    return this.run ? [...this.ghostPlayers.values()].filter((g) => g.ghost.routeId === this.run?.gates.route.id) : [];
  }

  get timer(): { id: string; seconds: number; parSeconds: number } | null {
    if (!this.run) return null;
    return { id: this.run.gates.route.id, seconds: this.run.ticks / this.tickRate, parSeconds: this.run.gates.route.parSeconds };
  }

  cancel(): void {
    this.run = null;
  }

  update(position: Vec3Tuple, yaw: number): RouteEvent[] {
    const events: RouteEvent[] = [];
    const starting = this.gates.find((g) => inGate(position, g.start, ROUTE_START_RADIUS));
    const run = this.run;

    if (run && !run.inStart && inGate(position, run.gates.finish, ROUTE_FINISH_RADIUS)) {
      run.ticks++;
      run.recorder.record(position, yaw);
      const seconds = run.ticks / this.tickRate;
      const ghost = this.ghostPlayers.get(run.gates.route.id);
      const beatGhost = ghost ? seconds < ghost.ghost.seconds : null;
      this.lastGhost = run.recorder.finish(seconds, this.tickRate);
      this.run = null;
      events.push({ type: 'route/finished', routeId: run.gates.route.id, seconds, beatGhost });
      return events;
    }

    if (starting && (!run || run.gates !== starting || run.farFromStart)) {
      this.run = { gates: starting, ticks: 0, inStart: true, farFromStart: false, recorder: new GhostRecorder(starting.route.id) };
      events.push({ type: 'route/started', routeId: starting.route.id, ghost: this.ghostPlayers.has(starting.route.id) });
    }

    const active = this.run;
    if (!active) return events;
    if (active.inStart) {
      if (active.gates === starting) {
        this.ghostPlayers.get(active.gates.route.id)?.restart();
        return events;
      }
      active.inStart = false;
    }
    active.ticks++;
    if (distanceXZ(position, active.gates.start) >= ROUTE_RESTART_DISTANCE) active.farFromStart = true;
    active.recorder.record(position, yaw);
    this.ghostPlayers.get(active.gates.route.id)?.advance();
    return events;
  }
}
