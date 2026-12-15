import { describe, expect, it } from 'vitest';
import {
  EventBus,
  LevelSchema,
  PHYSICS_TICK_HZ,
  type GameEvent,
  type InputFrame,
  type Level,
  type LevelRoute,
  type LevelSpline,
} from '../../../src/lib/contracts';
import { Autopilot, GameSim } from '../../../src/lib/sim';
import { level } from '../../../src/levels/aquarium-plaza/aquarium-plaza.level';

/**
 * Negative gate checks: each skill gate, driven with its skill taken away,
 * makes a real attempt (reaches the approach, often respawns) and never
 * enters the gate trigger.
 */

const parsed: Level = LevelSchema.parse(level);
const ATTEMPT_SECONDS = 20;

interface Run {
  readonly sim: GameSim;
  readonly events: GameEvent[];
  /** Highest feet height and furthest progress seen, for "made a real attempt" checks. */
  readonly peak: { y: number; x: number; z: number };
}

const ofType = <T extends GameEvent['type']>(events: readonly GameEvent[], type: T): Extract<GameEvent, { type: T }>[] =>
  events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

function spline(id: string): LevelSpline {
  const s = parsed.splines.find((x) => x.id === id);
  if (!s) throw new Error(`no spline ${id}`);
  return s;
}

function route(id: string): LevelRoute {
  const r = parsed.routes.find((x) => x.id === id);
  if (!r) throw new Error(`no route ${id}`);
  return r;
}

const entered = (run: Run): string[] => ofType(run.events, 'trigger/entered').map((e) => e.triggerId);

/**
 * Drives `pilot` from `checkpointId` until `triggerId` is entered, the player
 * respawns, or the time runs out. `frame` rewrites each pilot frame to take a skill away.
 */
function attempt(checkpointId: string, pilot: Autopilot, triggerId: string, frame: (f: InputFrame, sim: GameSim) => InputFrame): Run {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  const sim = new GameSim(parsed, bus, { checkpointId });
  const peak = { y: -Infinity, x: -Infinity, z: -Infinity };
  const run: Run = { sim, events, peak };
  const o = sim.player.origin;
  pilot.resync([o.x, o.y, o.z]);
  const done = (): boolean => entered(run).includes(triggerId) || ofType(events, 'player/respawned').length > 0;
  for (let tick = 0; tick < ATTEMPT_SECONDS * PHYSICS_TICK_HZ && !done(); tick++) {
    const view = { snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() };
    sim.step(frame(pilot.next(view), sim));
    const p = sim.player.origin;
    peak.y = Math.max(peak.y, p.y);
    peak.x = Math.max(peak.x, p.x);
    peak.z = Math.max(peak.z, p.z);
  }
  return run;
}

/** Surf input gone: on a ramp the strafe keys are released, so the rider slides off its bottom edge. */
const noSurf = (f: InputFrame, sim: GameSim): InputFrame => (sim.surfNormal() ? { ...f, left: false, right: false, forward: false } : f);
/** No air control at all: once off the ground the player only keeps the view, so every jump flies straight. */
const noStrafe = (f: InputFrame, sim: GameSim): InputFrame =>
  sim.snapshot().player.onGround || sim.ladderFacing() ? f : { ...f, left: false, right: false, forward: false, back: false };
/** Never ducks. */
const noDuck = (f: InputFrame): InputFrame => ({ ...f, duck: false });

describe('aquarium-plaza surf gates turn away a rider who does not surf', () => {
  const cases = [
    { routeId: 'ap-gate-clownfish', checkpointId: 'cp-lifeguard-tower', triggerId: 'ap-chrome-clownfish-ledge', towerTop: 512 },
    { routeId: 'ap-gate-weather', checkpointId: 'cp-weather-tower', triggerId: 'ap-weather-gadget-ledge', towerTop: 640 },
  ] as const;

  for (const c of cases) {
    it(`${c.routeId}: climbs, reaches the slide, slides off without surfing`, () => {
      const run = attempt(c.checkpointId, new Autopilot(route(c.routeId), spline(c.routeId)), c.triggerId, noSurf);
      // A real attempt: up the ladder and onto the slide.
      expect(run.peak.y).toBeGreaterThan(c.towerTop);
      expect(ofType(run.events, 'player/surf-start').length).toBeGreaterThan(0);
      expect(entered(run)).not.toContain(c.triggerId);
      // Ends on the plaza floor, well under the ledge.
      expect(run.sim.player.origin.y).toBeLessThan(64);
    });
  }

  /** Off the tower top past the slide's top edge, straight at the ledge: the slide is never touched. */
  const jumps = [
    {
      name: 'lifeguard tower to the clownfish tank',
      checkpointId: 'cp-lifeguard-tower',
      triggerId: 'ap-chrome-clownfish-ledge',
      towerTop: 512,
      points: [[-550, 8, 2200], [-550, 8, 2380], [-550, 528, 2380], [-550, 520, 2470], [-430, 520, 2685], [1000, 232, 2685]],
    },
    {
      name: 'weather tower to the shark-tank roof',
      checkpointId: 'cp-weather-tower',
      triggerId: 'ap-weather-gadget-ledge',
      towerTop: 640,
      points: [[8050, 8, 900], [8050, 8, 1180], [8050, 656, 1180], [8050, 648, 1300], [8180, 648, 1480], [8180, 328, 2450]],
    },
  ] as const;

  for (const j of jumps) {
    it(`no slide, no ledge: ${j.name}`, () => {
      const s: LevelSpline = { id: 'test-no-slide', closed: false, points: j.points.map((p) => [...p] as [number, number, number]) };
      const r: LevelRoute = { id: s.id, kind: 'speedrun', splineId: s.id, parSeconds: 1, hints: [] };
      const run = attempt(j.checkpointId, new Autopilot(r, s), j.triggerId, (f) => f);
      expect(run.peak.y).toBeGreaterThan(j.towerTop);
      expect(ofType(run.events, 'player/surf-start')).toHaveLength(0);
      expect(entered(run)).not.toContain(j.triggerId);
      expect(run.sim.player.origin.y).toBeLessThan(64);
    });
  }
});

describe('aquarium-plaza tetra duct turns away anyone who does not crouch-jump', () => {
  const gate = route('ap-gate-tetra');
  const variants = [
    { name: 'plain jump at the bench', hints: gate.hints.map((h) => (h.action === 'crouch-jump' ? { ...h, action: 'jump' as const } : h)) },
    { name: 'bhop into the bench', hints: [] },
  ];

  for (const v of variants) {
    it(`${v.name}: reaches the duct mouth, never gets in`, () => {
      const r: LevelRoute = { ...gate, hints: v.hints };
      const run = attempt('cp-mika-bench', new Autopilot(r, spline('ap-gate-tetra')), 'ap-bevel-tetra-duct', noDuck);
      // A real attempt: up against the sill (its face is at z 2600; the hull half-width is 16).
      expect(run.peak.z).toBeGreaterThan(2570);
      expect(ofType(run.events, 'player/jumped').length).toBeGreaterThan(0);
      expect(entered(run)).not.toContain('ap-bevel-tetra-duct');
    });
  }
});

describe('aquarium-plaza bubble column turns away a straight jump', () => {
  it('the gate line without air-strafe falls into the basin', () => {
    const run = attempt('cp-board-stairs', new Autopilot(route('ap-gate-bubble'), spline('ap-gate-bubble')), 'ap-bubble-dawn-ledge', noStrafe);
    expect(run.peak.y).toBeGreaterThan(576);
    expect(run.peak.x).toBeGreaterThan(3800);
    expect(entered(run)).not.toContain('ap-bubble-dawn-ledge');
  });

  /** Straight jumps off the board's end, aimed past either side of the pillar at the column behind it. */
  const aims = [
    { name: 'south edge, wide of the south face', from: 1540, to: [4300, 300, 1760] },
    { name: 'south edge, grazing the south face', from: 1540, to: [4300, 300, 1690] },
    { name: 'north edge, wide of the north face', from: 1460, to: [4300, 300, 1240] },
    { name: 'north edge, grazing the north face', from: 1460, to: [4300, 300, 1310] },
  ] as const;

  for (const a of aims) {
    it(`no strafe, no column: ${a.name}`, () => {
      const s: LevelSpline = {
        id: 'test-straight-jump',
        closed: false,
        points: [[2200, 8, 1500], [2700, 8, 1500], [3400, 584, 1500], [3780, 584, a.from], [...a.to]],
      };
      const r: LevelRoute = { ...route('ap-gate-bubble'), id: s.id, splineId: s.id };
      const run = attempt('cp-board-stairs', new Autopilot(r, s), 'ap-bubble-dawn-ledge', noStrafe);
      // A real attempt: off the board's end and past the pillar.
      expect(run.peak.y).toBeGreaterThan(576);
      expect(run.peak.x).toBeGreaterThan(4076);
      expect(entered(run)).not.toContain('ap-bubble-dawn-ledge');
    });
  }

  it('the ledge sits above any crouch-jump from the basin rim or the lily pad', () => {
    const ledge = parsed.triggers.find((t) => t.id === 'ap-bubble-dawn-ledge');
    const top = (id: string): number => {
      const b = parsed.brushes.find((x) => x.id === id);
      if (!b || b.kind !== 'aabb') throw new Error(`no box ${id}`);
      return b.max[1];
    };
    // Crouch-jump clears 74.8u; the ducked hull is 54u tall.
    const reach = Math.max(top('basin-rim-e'), top('lily-pad')) + 74.8 + 54;
    expect(ledge?.min[1] ?? 0).toBeGreaterThan(reach);
    // And the pillar top is out of a crouch-jump from the board.
    expect(top('fountain-pillar')).toBeGreaterThan(top('diving-board') + 74.8);
  });
});
