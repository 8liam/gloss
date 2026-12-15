import { describe, expect, it } from 'vitest';
import {
  EMPTY_INPUT_FRAME,
  EventBus,
  LevelSchema,
  PHYSICS_TICK_HZ,
  WalkthroughSchema,
  type GameEvent,
  type LevelRoute,
  type Vec3Tuple,
  type WalkthroughLeg,
} from '../../../src/lib/contracts';
import { Autopilot, GameSim } from '../../../src/lib/sim';
import { level } from '../../../src/levels/aquarium-plaza/aquarium-plaza.level';
import { walkthrough } from '../../../src/levels/aquarium-plaza/aquarium-plaza.walkthrough';

/** A leg is done once the player is this close (XZ) to its last spline point, and within LEG_END_HEIGHT of it. */
const LEG_END_RADIUS = 96;
const LEG_END_HEIGHT = 128;
/** Main-quest restore objective (DESIGN.md, main-plaza-reboot). */
const RESTORE_TARGET = 60;

interface LegResult {
  readonly id: string;
  readonly optional: boolean;
  readonly reached: boolean;
  readonly seconds: number;
  readonly maxSeconds: number;
  readonly respawns: number;
  readonly restoredPercent: number;
}

/**
 * Plays every leg in order, optional ones included, in one continuous sim
 * through real physics: the autopilot drives each leg's spline, then the
 * leg's steps run (interact presses, waits).
 */
function playWalkthrough(): { results: LegResult[]; events: GameEvent[]; sim: GameSim } {
  const parsed = LevelSchema.parse(level);
  const plan = WalkthroughSchema.parse(walkthrough);
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  const sim = new GameSim(parsed, bus);
  const origin = (): Vec3Tuple => [sim.player.origin.x, sim.player.origin.y, sim.player.origin.z];
  const respawnCount = (): number => events.filter((e) => e.type === 'player/respawned').length;

  const runLeg = (leg: WalkthroughLeg): LegResult => {
    const spline = parsed.splines.find((s) => s.id === leg.splineId);
    const end = spline?.points[spline.points.length - 1];
    if (!spline || !end) throw new Error(`leg ${leg.id}: unknown spline ${leg.splineId}`);
    const route: LevelRoute = { id: `leg-${leg.id}`, kind: 'speedrun', splineId: spline.id, parSeconds: leg.maxSeconds, hints: leg.hints };
    const pilot = new Autopilot(route, spline);
    const before = respawnCount();
    let seen = before;
    const maxTicks = Math.ceil(leg.maxSeconds * PHYSICS_TICK_HZ);
    let ticks = 0;
    const atEnd = (): boolean => {
      const p = origin();
      return Math.hypot(p[0] - end[0], p[2] - end[2]) <= LEG_END_RADIUS && Math.abs(p[1] - end[1]) <= LEG_END_HEIGHT;
    };
    while (ticks < maxTicks && !atEnd()) {
      sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
      ticks++;
      if (respawnCount() > seen) {
        seen = respawnCount();
        pilot.resync(origin());
      }
    }
    const reached = atEnd();
    const seconds = ticks / PHYSICS_TICK_HZ;
    const yaw = sim.player.yaw;
    for (const step of leg.then) {
      if (step.kind === 'interact') {
        sim.step({ ...EMPTY_INPUT_FRAME, yaw, interact: true });
        sim.step({ ...EMPTY_INPUT_FRAME, yaw });
      } else if (step.kind === 'wait') {
        for (let i = 0; i < Math.round(step.seconds * PHYSICS_TICK_HZ); i++) sim.step({ ...EMPTY_INPUT_FRAME, yaw });
      }
      // 'choose' answers a dialogue: the story runtime's job, not the sim's.
    }
    return {
      id: leg.id,
      optional: leg.optional,
      reached,
      seconds,
      maxSeconds: leg.maxSeconds,
      respawns: respawnCount() - before,
      restoredPercent: sim.glossField.restoredPercent,
    };
  };

  return { results: plan.legs.map(runLeg), events, sim };
}

describe('aquarium-plaza walkthrough', () => {
  const { results, events } = playWalkthrough();
  const ofType = <T extends GameEvent['type']>(type: T): Extract<GameEvent, { type: T }>[] =>
    events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

  it('reports leg times', () => {
    const table = results.map(
      (r) =>
        `${r.optional ? '(opt) ' : '      '}${r.id.padEnd(20)} ${r.seconds.toFixed(2).padStart(6)} s / ${r.maxSeconds} s  respawns ${r.respawns}  restored ${r.restoredPercent.toFixed(1)}%`,
    );
    console.log(`aquarium-plaza walkthrough\n${table.join('\n')}`);
    expect(results.length).toBe(walkthrough.legs.length);
  });

  for (const leg of walkthrough.legs) {
    it(`leg ${leg.id} reaches its spline end within ${leg.maxSeconds} s without falling`, () => {
      const r = results.find((x) => x.id === leg.id);
      expect(r?.reached, `leg ${leg.id} reached`).toBe(true);
      expect(r?.seconds ?? Infinity).toBeLessThanOrEqual(leg.maxSeconds);
      expect(r?.respawns, `leg ${leg.id} respawns`).toBe(0);
    });
  }

  it('paints the flattened quarter past the main-quest target before meeting Mika', () => {
    const restore = results.find((r) => r.id === 'restore');
    expect(restore?.restoredPercent ?? 0).toBeGreaterThanOrEqual(RESTORE_TARGET);
    expect(ofType('area/restored').map((e) => e.percent)).toEqual(expect.arrayContaining([25, 50]));
  });

  it('enters every reach and skill-gate trigger', () => {
    const entered = new Set(ofType('trigger/entered').map((e) => e.triggerId));
    for (const id of ['ap-arrival', 'ap-chrome-clownfish-ledge', 'ap-bevel-tetra-duct', 'ap-bubble-dawn-ledge', 'ap-weather-gadget-ledge'])
      expect(entered.has(id), id).toBe(true);
  });

  it('collects every fish, gadget and wallpaper and delivers the kiosk orb', () => {
    const found = ofType('collectible/found').map((e) => e.itemId);
    expect(found).toEqual(expect.arrayContaining(['chrome-clownfish', 'bevel-tetra', 'weather-gadget', 'bubble-dawn']));
    expect(ofType('orb/delivered').map((e) => e.deliveryId)).toContain('ap-kiosk-refill');
  });

  it('runs the tank ring and leaves for Lagoon Key', () => {
    expect(ofType('route/finished').map((e) => e.routeId)).toContain('ap-tank-ring');
    expect(ofType('area/exited')).toEqual([{ type: 'area/exited', area: 'aquarium-plaza', target: 'lagoon-key' }]);
  });
});
