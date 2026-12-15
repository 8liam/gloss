import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT_FRAME, EventBus, PHYSICS_TICK_HZ, type GameEvent, type Vec3Tuple, type WalkthroughLeg } from '../../../src/lib/contracts';
import { Autopilot, GameSim } from '../../../src/lib/sim';
import { getLevel, getWalkthrough } from '../../../src/levels/registry';

/**
 * Plays the Skyrail Heights walkthrough leg by leg in one sim, optional legs
 * included, through real physics. A leg passes when the player gets within
 * LEG_END_RADIUS of its spline end inside maxSeconds without a respawn.
 */
const LEG_END_RADIUS = 48;
/** Interact steps need the player this close to the entity (units, 3D). */
const INTERACT_REACH = 160;

interface LegResult {
  readonly id: string;
  readonly reached: boolean;
  readonly seconds: number;
  readonly respawns: number;
}

const distance = (a: Vec3Tuple, b: Vec3Tuple): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function origin(sim: GameSim): Vec3Tuple {
  const o = sim.player.origin;
  return [o.x, o.y, o.z];
}

function playLeg(sim: GameSim, leg: WalkthroughLeg, respawns: () => number): LegResult {
  const spline = sim.level.splines.find((s) => s.id === leg.splineId);
  if (!spline) throw new Error(`leg ${leg.id}: unknown spline ${leg.splineId}`);
  const end = spline.points[spline.points.length - 1] ?? spline.points[0];
  if (!end) throw new Error(`leg ${leg.id}: empty spline`);
  const pilot = new Autopilot({ id: leg.id, kind: 'time-trial', splineId: leg.splineId, parSeconds: leg.maxSeconds, hints: leg.hints }, spline);
  pilot.resync(origin(sim));
  const before = respawns();
  const maxTicks = Math.ceil(leg.maxSeconds * PHYSICS_TICK_HZ);
  let ticks = 0;
  let reached = false;
  while (ticks < maxTicks) {
    if (distance(origin(sim), end) <= LEG_END_RADIUS) {
      reached = true;
      break;
    }
    sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
    ticks++;
  }
  return { id: leg.id, reached, seconds: ticks / PHYSICS_TICK_HZ, respawns: respawns() - before };
}

function runSteps(sim: GameSim, leg: WalkthroughLeg): void {
  for (const step of leg.then) {
    switch (step.kind) {
      case 'interact': {
        const entity = sim.level.entities.find((e) => e.id === step.entityId);
        if (!entity) throw new Error(`leg ${leg.id}: unknown entity ${step.entityId}`);
        expect(distance(origin(sim), entity.position), `leg ${leg.id} reach ${step.entityId}`).toBeLessThanOrEqual(INTERACT_REACH);
        sim.step({ ...EMPTY_INPUT_FRAME, yaw: sim.player.yaw, interact: true });
        break;
      }
      case 'wait': {
        const frame = { ...EMPTY_INPUT_FRAME, yaw: sim.player.yaw };
        for (let i = 0; i < Math.round(step.seconds * PHYSICS_TICK_HZ); i++) sim.step(frame);
        break;
      }
      case 'choose':
        // Skyrail Heights has no dialogue choices.
        throw new Error(`leg ${leg.id}: unexpected choice step`);
    }
  }
}

describe('skyrail-heights walkthrough', () => {
  const level = getLevel('skyrail-heights');
  const walkthrough = getWalkthrough('skyrail-heights');
  const events: GameEvent[] = [];
  const bus = new EventBus((error) => {
    throw error;
  });
  bus.onAny((e) => events.push(e));
  const sim = new GameSim(level, bus);
  let respawnCount = 0;
  bus.on('player/respawned', () => respawnCount++);

  const results: LegResult[] = [];
  let restoredAfterMain = 0;
  for (const leg of walkthrough?.legs ?? []) {
    const result = playLeg(sim, leg, () => respawnCount);
    results.push(result);
    if (!result.reached || result.respawns > 0) break;
    runSteps(sim, leg);
    if (leg.id === 'main-run') restoredAfterMain = sim.glossField.restoredPercent;
  }
  console.info(
    `[skyrail-heights] walkthrough legs:\n${results
      .map((r) => `  ${r.id}: ${r.reached ? 'reached' : 'FAILED'} in ${r.seconds.toFixed(2)}s, respawns ${r.respawns}`)
      .join('\n')}\n  restored after main run: ${restoredAfterMain.toFixed(1)}%`,
  );

  it('has main and optional legs', () => {
    expect(walkthrough?.legs.some((l) => !l.optional)).toBe(true);
    expect(walkthrough?.legs.some((l) => l.optional)).toBe(true);
  });

  it('reaches the end of every leg in time without a respawn', () => {
    expect(results).toHaveLength(walkthrough?.legs.length ?? -1);
    for (const r of results) {
      expect(r.reached, `leg ${r.id}`).toBe(true);
      expect(r.respawns, `respawns on leg ${r.id}`).toBe(0);
    }
  });

  it('repaints the flattened roofs past the main quest threshold during the main run', () => {
    // main-skyrail-run needs restore 60; area/restored fires at 75.
    expect(restoredAfterMain).toBeGreaterThanOrEqual(75);
  });

  it('fires every story event the area needs', () => {
    const triggers = events.flatMap((e) => (e.type === 'trigger/entered' ? [e.triggerId] : []));
    expect(triggers).toEqual(expect.arrayContaining(['sh-arrival', 'sh-gradient-koi-ledge']));
    expect(triggers.indexOf('sh-arrival')).toBeLessThan(triggers.indexOf('sh-gradient-koi-ledge'));
    const finished = events.flatMap((e) => (e.type === 'route/finished' ? [e.routeId] : []));
    expect(finished).toEqual(expect.arrayContaining(['sh-bubble-trail', 'sh-turbine-sunset-line', 'sh-mood-meter-vents', 'sh-maglev-sprint']));
    const delivered = events.flatMap((e) => (e.type === 'orb/delivered' ? [e.deliveryId] : []));
    expect(delivered).toEqual(['sh-rooftop-relay', 'sh-antenna-orb']);
    const found = events.flatMap((e) => (e.type === 'collectible/found' ? [e.itemId] : []));
    expect(found).toEqual(['turbine-sunset', 'mood-meter', 'gradient-koi']);
    expect(events.some((e) => e.type === 'area/restored' && e.percent >= 75)).toBe(true);
    expect(events.some((e) => e.type === 'area/exited')).toBe(false);
  });
});
