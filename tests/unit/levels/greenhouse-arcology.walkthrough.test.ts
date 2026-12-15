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
import { Autopilot, GameSim, SplinePath } from '../../../src/lib/sim';
import { level as levelInput } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.level';
import { walkthrough as walkthroughInput } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.walkthrough';

/**
 * Plays every walkthrough leg, optional ones included, in one sim through
 * real physics. Each leg must start where the last one stopped, reach its
 * spline's end within maxSeconds, and never respawn.
 */
const level = LevelSchema.parse(levelInput);
const walkthrough = WalkthroughSchema.parse(walkthroughInput);

/** The end counts as reached inside this horizontal radius and height band (units)... */
const END_RADIUS = 40;
const END_HEIGHT = 64;
/** ...once progress along the spline is this close to its length, so passing near the end early does not count. */
const END_PROGRESS_SLACK = 96;
/** Progress search window, in segments behind and ahead of the current one. */
const SEARCH_BACK = 1;
const SEARCH_AHEAD = 3;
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
    const path = new SplinePath(spline.points);
    let segment = path.project(origin()).segment;
    let progress = 0;
    const respawnsBefore = events.filter((e) => e.type === 'player/respawned').length;
    pilot.resync(origin());

    let ticks = 0;
    let reached = false;
    while (ticks < leg.maxSeconds * PHYSICS_TICK_HZ) {
      const p = origin();
      const proj = path.project(p, segment - SEARCH_BACK, segment + SEARCH_AHEAD);
      if (proj.s > progress) {
        progress = proj.s;
        segment = proj.segment;
      }
      if (progress >= path.length - END_PROGRESS_SLACK && Math.hypot(p[0] - end[0], p[2] - end[2]) < END_RADIUS && Math.abs(p[1] - end[1]) < END_HEIGHT) {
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

  it('ends on the pier back to Lagoon Key', () => {
    expect(events).toContainEqual(expect.objectContaining({ type: 'area/exited', target: 'lagoon-key' }));
  });
});
