import { describe, expect, it } from 'vitest';
import {
  EMPTY_INPUT_FRAME,
  EventBus,
  LevelSchema,
  PHYSICS_TICK_HZ,
  WalkthroughSchema,
  type GameEvent,
  type Level,
  type LevelSpline,
  type Vec3Tuple,
  type WalkthroughLeg,
} from '../../../src/lib/contracts';
import { Autopilot, GameSim, SplinePath } from '../../../src/lib/sim';
import { LAGOON_WALKTHROUGH_TEST as T } from '../../../src/levels/lagoon-key/lagoon-key.config';
import { level as levelInput } from '../../../src/levels/lagoon-key/lagoon-key.level';
import { walkthrough as walkthroughInput } from '../../../src/levels/lagoon-key/lagoon-key.walkthrough';

/**
 * Plays every Lagoon Key walkthrough leg, optional ones too, in order in one
 * sim through the real physics. Each leg must reach its spline end inside
 * maxSeconds without a respawn. NPC interacts are checked by distance: the
 * sim only emits `interact` for interact entities, not NPCs.
 */
const level: Level = LevelSchema.parse(levelInput);
const walkthrough = WalkthroughSchema.parse(walkthroughInput);

interface LegResult {
  readonly reached: boolean;
  readonly seconds: number;
  readonly respawns: number;
  readonly log: string[];
}

/** Monotonic progress along a spline, searched a few segments around the last one (as the autopilot does). */
class Progress {
  private s = 0;
  private segment = 0;
  constructor(private readonly path: SplinePath) {}
  reset(p: Vec3Tuple): void {
    const q = this.path.project(p);
    this.s = q.s;
    this.segment = q.segment;
  }
  update(p: Vec3Tuple): number {
    const q = this.path.project(p, this.segment - 1, this.segment + 3);
    if (q.s > this.s) {
      this.s = q.s;
      this.segment = q.segment;
    }
    return this.s;
  }
}

function origin(sim: GameSim): Vec3Tuple {
  return [sim.player.origin.x, sim.player.origin.y, sim.player.origin.z];
}

function splineOf(id: string): LevelSpline {
  const spline = level.splines.find((s) => s.id === id);
  if (!spline) throw new Error(`no spline ${id}`);
  return spline;
}

function runLeg(sim: GameSim, events: GameEvent[], leg: WalkthroughLeg): LegResult {
  const spline = splineOf(leg.splineId);
  const pilot = new Autopilot({ id: leg.id, kind: 'speedrun', splineId: spline.id, parSeconds: leg.maxSeconds, hints: leg.hints }, spline);
  const path = new SplinePath(spline.points, spline.closed);
  const progress = new Progress(path);
  const end = spline.points[spline.points.length - 1] ?? spline.points[0];
  if (!end) throw new Error(`empty spline ${spline.id}`);
  const log: string[] = [];
  const first = events.length;
  pilot.resync(origin(sim));
  progress.reset(origin(sim));
  const maxTicks = Math.ceil(leg.maxSeconds * PHYSICS_TICK_HZ);
  let ticks = 0;
  let reached = false;
  while (ticks < maxTicks && !reached) {
    sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
    for (const hint of pilot.takeFired()) log.push(`t${ticks} hint ${hint}`);
    ticks++;
    const p = origin(sim);
    const s = progress.update(p);
    reached = s >= path.length * T.endProgress && Math.hypot(p[0] - end[0], p[2] - end[2]) <= T.endRadius && Math.abs(p[1] - end[1]) <= T.endHeight;
  }
  const legEvents = events.slice(first);
  for (const e of legEvents) if (e.type !== 'gloss/changed' && e.type !== 'player/jumped' && e.type !== 'player/landed') log.push(JSON.stringify(e));
  const p = origin(sim);
  log.push(`end at ${p.map((v) => v.toFixed(0)).join(',')}`);
  return { reached, seconds: ticks / PHYSICS_TICK_HZ, respawns: legEvents.filter((e) => e.type === 'player/respawned').length, log };
}

/** Runs a leg's `then` steps. Interact on an NPC is a distance check; the sim has no NPC interact. */
function runSteps(sim: GameSim, leg: WalkthroughLeg): void {
  for (const step of leg.then) {
    if (step.kind === 'interact') {
      const entity = level.entities.find((e) => e.id === step.entityId);
      expect(entity, `entity ${step.entityId}`).toBeDefined();
      if (!entity) continue;
      const p = origin(sim);
      const d = Math.hypot(p[0] - entity.position[0], p[2] - entity.position[2]);
      expect(d, `leg ${leg.id}: ${step.entityId} is ${d.toFixed(0)}u away`).toBeLessThanOrEqual(T.talkRadius);
      sim.step({ ...EMPTY_INPUT_FRAME, interact: true, yaw: sim.player.yaw });
      sim.step({ ...EMPTY_INPUT_FRAME, yaw: sim.player.yaw });
    } else if (step.kind === 'wait') {
      for (let i = 0; i < step.seconds * PHYSICS_TICK_HZ; i++) sim.step({ ...EMPTY_INPUT_FRAME, yaw: sim.player.yaw });
    }
  }
}

describe('lagoon-key walkthrough', () => {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  const sim = new GameSim(level, bus);
  const times: string[] = [];

  it('has main-story legs first, side content optional, and a required leg back to the dock last', () => {
    const firstOptional = walkthrough.legs.findIndex((l) => l.optional);
    const last = walkthrough.legs.length - 1;
    expect(firstOptional).toBeGreaterThan(0);
    expect(walkthrough.legs.slice(firstOptional, last).every((l) => l.optional)).toBe(true);
    expect(walkthrough.legs[last]).toMatchObject({ id: 'to-piers', optional: false });
  });

  for (const leg of walkthrough.legs) {
    it(`plays leg ${leg.id}${leg.optional ? ' (optional)' : ''}`, () => {
      const result = runLeg(sim, events, leg);
      times.push(`${leg.id}: ${result.seconds.toFixed(2)}s / ${leg.maxSeconds}s`);
      expect(result.respawns, result.log.join('\n')).toBe(0);
      expect(result.reached, result.log.join('\n')).toBe(true);
      runSteps(sim, leg);
    });
  }

  it('completed every objective the legs drive', () => {
    console.info(['lagoon-key walkthrough legs:', ...times.map((t) => `  ${t}`)].join('\n'));
    const triggered = new Set(events.flatMap((e) => (e.type === 'trigger/entered' ? [e.triggerId] : [])));
    for (const id of [
      'lk-dock-gate',
      'lk-lighthouse-door',
      'lk-confident-clock-ledge',
      'lk-turbine-1-top',
      'lk-turbine-2-top',
      'lk-turbine-3-top',
      'lk-filter-1',
      'lk-filter-2',
      'lk-filter-3',
      'lk-kite-dune-1',
      'lk-kite-dune-2',
      'lk-kite-landing',
      'lk-glass-guppy-sandbar',
    ])
      expect(triggered.has(id), `trigger ${id}`).toBe(true);
    const delivered = events.flatMap((e) => (e.type === 'orb/delivered' ? [e.deliveryId] : []));
    expect(delivered).toEqual(['lk-first-orb', 'lk-ferry-north', 'lk-ferry-south']);
    // ada-clarity-news is a talk trigger: it only counts for main-first-sync once the first orb is in.
    const firstDelivery = events.findIndex((e) => e.type === 'orb/delivered' && e.deliveryId === 'lk-first-orb');
    const firstDoor = events.findIndex((e) => e.type === 'trigger/entered' && e.triggerId === 'lk-lighthouse-door');
    expect(firstDelivery).toBeGreaterThanOrEqual(0);
    expect(firstDelivery, 'first orb delivered before the door trigger fires').toBeLessThan(firstDoor);
    const found = events.flatMap((e) => (e.type === 'collectible/found' ? [e.itemId] : []));
    expect(found.sort()).toEqual(['confident-clock', 'glass-guppy']);
    expect(events.some((e) => e.type === 'route/finished' && e.routeId === 'lk-dune-loop')).toBe(true);
    expect(events.some((e) => e.type === 'area/exited'), 'no area exit on any leg').toBe(false);
    expect(events.some((e) => e.type === 'flattener/hunting' || e.type === 'flattener/touched'), 'Flatteners stay off every leg').toBe(false);
  });
});
