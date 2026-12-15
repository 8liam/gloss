import { beforeAll, describe, expect, it } from 'vitest';
import {
  EMPTY_INPUT_FRAME,
  EventBus,
  LevelSchema,
  PHYSICS_TICK_HZ,
  WalkthroughSchema,
  type GameEvent,
  type Vec3Tuple,
} from '../../../src/lib/contracts';
import { PLAYTHROUGH } from '../../../src/lib/game/playthrough/playthrough.config';
import { Autopilot, GameSim } from '../../../src/lib/sim';
import { ROUTE_FINISH_RADIUS, ROUTE_GATE_HALF_HEIGHT, ROUTE_RESTART_DISTANCE } from '../../../src/lib/sim/routes/routes.config';
import { level as levelInput } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.level';
import { walkthrough as walkthroughInput } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.walkthrough';
import { yawFacing } from '../../../src/utils/math/angles';

/**
 * Plays every walkthrough leg, optional ones included, in one sim through
 * real physics. Each leg must start where the last one stopped and reach its
 * spline's end within maxSeconds, both by the playthrough driver's own rules,
 * and never respawn.
 */
const level = LevelSchema.parse(levelInput);
const walkthrough = WalkthroughSchema.parse(walkthroughInput);

/** Restore percent the main quest needs before Ada's radio call. */
const RESTORE_FOR_RADIO = 60;

interface LegResult {
  readonly id: string;
  readonly optional: boolean;
  /** Horizontal and vertical distance from the player to the spline's first point when the leg starts. */
  readonly startGap: { readonly xz: number; readonly y: number };
  readonly reached: boolean;
  readonly seconds: number;
  readonly respawns: number;
  readonly maxSeconds: number;
}

const legs: LegResult[] = [];
const events: GameEvent[] = [];
let restoredAtRadio = -1;

beforeAll(() => {
  const bus = new EventBus((error) => {
    throw error;
  });
  bus.onAny((e) => events.push(e));
  const sim = new GameSim(level, bus);
  const origin = (): Vec3Tuple => [sim.player.origin.x, sim.player.origin.y, sim.player.origin.z];
  bus.onAny((e) => {
    if (e.type === 'trigger/entered' && e.triggerId === 'ga-canopy-radio' && restoredAtRadio < 0) restoredAtRadio = sim.glossField.restoredPercent;
  });

  for (const leg of walkthrough.legs) {
    const spline = level.splines.find((s) => s.id === leg.splineId);
    if (!spline) throw new Error(`leg ${leg.id}: no spline ${leg.splineId}`);
    const first = spline.points[0] ?? [0, 0, 0];
    const end = spline.points[spline.points.length - 1] ?? first;
    const startGap = { xz: Math.hypot(origin()[0] - first[0], origin()[2] - first[2]), y: Math.abs(origin()[1] - first[1]) };
    const pilot = new Autopilot({ id: leg.id, kind: 'time-trial', splineId: spline.id, parSeconds: leg.maxSeconds, hints: leg.hints }, spline);
    const respawnsBefore = events.filter((e) => e.type === 'player/respawned').length;
    pilot.resync(origin());

    // The playthrough driver's end gate: the route finish cylinder, and a leg whose ends are close must first get away.
    const xz = (a: Vec3Tuple, b: Vec3Tuple): number => Math.hypot(a[0] - b[0], a[2] - b[2]);
    const mustLeave = xz(first, end) < ROUTE_RESTART_DISTANCE;
    let left = false;
    const arrived = (): boolean => {
      const p = origin();
      if (xz(p, first) >= ROUTE_RESTART_DISTANCE) left = true;
      return (left || !mustLeave) && xz(p, end) <= ROUTE_FINISH_RADIUS && Math.abs(p[1] - end[1]) <= ROUTE_GATE_HALF_HEIGHT;
    };
    let ticks = 0;
    let reached = false;
    while (ticks < leg.maxSeconds * PHYSICS_TICK_HZ) {
      if (arrived()) {
        reached = true;
        break;
      }
      sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
      ticks++;
    }

    for (const step of leg.then) {
      if (step.kind === 'interact') {
        sim.step({ ...EMPTY_INPUT_FRAME, interact: true });
        sim.step(EMPTY_INPUT_FRAME);
      } else if (step.kind === 'wait') {
        for (let i = 0; i < step.seconds * PHYSICS_TICK_HZ; i++) sim.step(EMPTY_INPUT_FRAME);
      }
    }
    const respawns = events.filter((e) => e.type === 'player/respawned').length - respawnsBefore;
    legs.push({ id: leg.id, optional: leg.optional, startGap, reached, seconds: ticks / PHYSICS_TICK_HZ, respawns, maxSeconds: leg.maxSeconds });
  }
  // Leave like the playthrough driver does: walk straight to the area-exit trigger's centre.
  const exit = level.triggers.find((t) => t.kind === 'area-exit' && t.targetArea === 'lagoon-key');
  if (!exit) throw new Error('no area-exit to lagoon-key');
  const door: Vec3Tuple = [(exit.min[0] + exit.max[0]) / 2, exit.min[1], (exit.min[2] + exit.max[2]) / 2];
  for (let tick = 0; tick < PLAYTHROUGH.travelSeconds * PHYSICS_TICK_HZ && !events.some((e) => e.type === 'area/exited'); tick++) {
    const p = origin();
    sim.step({ ...EMPTY_INPUT_FRAME, forward: true, yaw: yawFacing(door[0] - p[0], door[2] - p[2]) });
  }

  for (const l of legs)
    console.info(`[greenhouse-arcology] ${l.optional ? 'side' : 'main'} ${l.id}: ${l.seconds.toFixed(1)}s / max ${l.maxSeconds}s${l.reached ? '' : ' NOT REACHED'}`);
});

describe('greenhouse-arcology walkthrough', () => {
  for (const leg of walkthrough.legs) {
    it(`leg ${leg.id}${leg.optional ? ' (optional)' : ''} reaches its spline end without respawning`, () => {
      const result = legs.find((l) => l.id === leg.id);
      expect(result, `leg ${leg.id} ran`).toBeDefined();
      // The same start check as the playthrough driver: XZ and height tolerances, separately.
      expect(result?.startGap.xz, 'starts where the last leg stopped (XZ)').toBeLessThan(PLAYTHROUGH.legStartTolerance);
      expect(result?.startGap.y, 'starts where the last leg stopped (height)').toBeLessThan(PLAYTHROUGH.legStartHeightTolerance);
      expect(result?.reached, `reached within ${leg.maxSeconds}s`).toBe(true);
      expect(result?.respawns).toBe(0);
    });
  }

  it('completes the main quest beats in order and restores 60% before the radio', () => {
    const triggers = events.flatMap((e) => (e.type === 'trigger/entered' ? [e.triggerId] : []));
    const firstOf = (id: string): number => triggers.indexOf(id);
    expect(firstOf('ga-atrium')).toBeGreaterThanOrEqual(0);
    expect(firstOf('ga-canopy')).toBeGreaterThan(firstOf('ga-atrium'));
    expect(firstOf('ga-canopy-radio')).toBeGreaterThan(firstOf('ga-canopy'));
    expect(restoredAtRadio).toBeGreaterThanOrEqual(RESTORE_FOR_RADIO);
  });

  it('clears every side quest: gates, collectibles, the delivery and both routes', () => {
    const triggers = new Set(events.flatMap((e) => (e.type === 'trigger/entered' ? [e.triggerId] : [])));
    for (const id of ['ga-dropshadow-pufferfish-shelf', 'ga-reflection-axolotl-ledge', 'ga-dew-leaf-ledge']) expect(triggers.has(id), id).toBe(true);
    const found = events.flatMap((e) => (e.type === 'collectible/found' ? [e.itemId] : []));
    expect(found.sort()).toEqual(['dew-leaf', 'dropshadow-pufferfish', 'reflection-axolotl', 'sticky-note']);
    expect(events.some((e) => e.type === 'orb/delivered' && e.deliveryId === 'ga-seed-vault')).toBe(true);
    const finished = new Set(events.flatMap((e) => (e.type === 'route/finished' ? [e.routeId] : [])));
    expect(finished.has('ga-vine-climb')).toBe(true);
    expect(finished.has('ga-sticky-note-line')).toBe(true);
  });

  it('never gets touched by a Flattener, the radio call and every NPC chat included', () => {
    expect(events.filter((e) => e.type === 'flattener/touched')).toEqual([]);
  });

  it('walks out onto the pier back to Lagoon Key', () => {
    expect(events).toContainEqual(expect.objectContaining({ type: 'area/exited', target: 'lagoon-key' }));
  });
});
