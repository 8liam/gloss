import { describe, expect, it } from 'vitest';
import {
  EMPTY_INPUT_FRAME,
  EventBus,
  HUB_AREA_ID,
  PHYSICS_TICK_HZ,
  type GameEvent,
  type SaveData,
  type Vec3Tuple,
  type WalkthroughLeg,
} from '../../../src/lib/contracts';
import { GameSession, type LevelSource } from '../../../src/lib/game';
import { PLAYTHROUGH, PlaythroughDriver, registryLevels } from '../../../src/lib/game/playthrough';
import { Autopilot, GameSim } from '../../../src/lib/sim';
import { ROUTE_FINISH_RADIUS, ROUTE_GATE_HALF_HEIGHT } from '../../../src/lib/sim/routes/routes.config';
import { getStoryData } from '../../../src/lib/story';
import { getLevel, getWalkthrough } from '../../../src/levels/registry';
import { yawFacing } from '../../../src/utils/math/angles';
import { createSession, driveStory, fixtureLevels } from '../game/helpers';

/**
 * Plays the Skyrail Heights walkthrough leg by leg in one sim, optional legs
 * included, through real physics. A leg passes when the player reaches its
 * spline end inside maxSeconds without a respawn. The end gate is the
 * playthrough driver's: the route finish cylinder round the last point.
 */
/** Interact steps need the player this close to the entity (units, 3D). */
const INTERACT_REACH = 160;

interface LegResult {
  readonly id: string;
  readonly reached: boolean;
  readonly seconds: number;
  readonly respawns: number;
}

const distance = (a: Vec3Tuple, b: Vec3Tuple): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const atEnd = (at: Vec3Tuple, end: Vec3Tuple): boolean =>
  Math.hypot(at[0] - end[0], at[2] - end[2]) <= ROUTE_FINISH_RADIUS && Math.abs(at[1] - end[1]) <= ROUTE_GATE_HALF_HEIGHT;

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
    if (atEnd(origin(sim), end)) {
      reached = true;
      break;
    }
    sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
    ticks++;
  }
  return { id: leg.id, reached, seconds: ticks / PHYSICS_TICK_HZ, respawns: respawns() - before };
}

/** Walk straight at a point, as the playthrough driver does before an interact. */
function walkTo(sim: GameSim, target: Vec3Tuple): void {
  for (let i = 0; i < Math.ceil(PLAYTHROUGH.approachSeconds * PHYSICS_TICK_HZ); i++) {
    const at = origin(sim);
    const dx = target[0] - at[0];
    const dz = target[2] - at[2];
    if (Math.hypot(dx, dz) <= PLAYTHROUGH.approachDistance) return;
    sim.step({ ...EMPTY_INPUT_FRAME, forward: true, yaw: yawFacing(dx, dz) });
  }
}

function runSteps(sim: GameSim, leg: WalkthroughLeg): void {
  for (const step of leg.then) {
    switch (step.kind) {
      case 'interact': {
        const entity = sim.level.entities.find((e) => e.id === step.entityId);
        if (!entity) throw new Error(`leg ${leg.id}: unknown entity ${step.entityId}`);
        walkTo(sim, entity.position);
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

/**
 * The same walkthrough through GameSession and the playthrough driver, so NPC
 * talk, quest offers and dialogue run as in the game. From a save at the
 * Heights' chapter, required legs complete main-skyrail-run; with optional
 * legs every Skyrail quest completes. Both runs then walk exit-lagoon-key into
 * sh-exit-east and land in the hub.
 */
const SESSION_TIMEOUT_MS = 300_000;
const AREA = 'skyrail-heights';
const MAIN_QUEST = 'main-skyrail-run';

/** A save at the area's chapter with every earlier main quest done (story only, on fixture levels). */
function saveAtSkyrailChapter(): SaveData {
  const chapter = getStoryData().quests.find((q) => q.id === MAIN_QUEST)?.chapter ?? 0;
  const { session } = createSession();
  session.enterArea(HUB_AREA_ID);
  driveStory(session, { finalChoice: 'archive', includeSide: false, untilChapter: chapter });
  const save = structuredClone(session.save);
  session.dispose();
  return save;
}

/** Registry levels, with the fixture course standing in for any area that has no level yet (the hub, on this branch). */
const fixtures = fixtureLevels();
const levels: LevelSource = {
  has: (area) => registryLevels.has(area) || fixtures.has(area),
  get: (area) => (registryLevels.has(area) ? registryLevels.get(area) : fixtures.get(area)),
};

interface SessionRun {
  readonly events: GameEvent[];
  readonly completed: readonly string[];
  /** Respawns over the area's legs, before the exit. */
  readonly respawns: number;
  readonly area: string | null;
}

function playThroughSession(includeOptional: boolean): SessionRun {
  const walkthrough = getWalkthrough(AREA);
  if (!walkthrough) throw new Error(`no walkthrough for ${AREA}`);
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  const session = new GameSession({ levels, bus, save: saveAtSkyrailChapter() });
  // The target only matters for the final choice, which the Heights never reach.
  const driver = new PlaythroughDriver(session, 'archive');
  if (!session.enterArea(AREA)) throw new Error(`${AREA} is locked`);
  driver.playLegs(walkthrough, includeOptional);
  const completed = [...driver.questsCompleted];
  const respawns = driver.legs.reduce((sum, leg) => sum + leg.respawns, 0);
  driver.travel(HUB_AREA_ID);
  driver.dispose();
  session.dispose();
  return { events, completed, respawns, area: session.area };
}

const exits = (events: readonly GameEvent[]) => events.flatMap((e) => (e.type === 'area/exited' ? [e] : []));

describe('skyrail-heights walkthrough through GameSession', () => {
  it(
    'completes main-skyrail-run on the required legs, then leaves for the hub by exit-lagoon-key',
    () => {
      const run = playThroughSession(false);
      expect(run.respawns).toBe(0);
      expect(run.completed).toContain(MAIN_QUEST);
      expect(run.events).toContainEqual({ type: 'quest/completed', questId: MAIN_QUEST });
      expect(exits(run.events)).toEqual([{ type: 'area/exited', area: AREA, target: HUB_AREA_ID }]);
      expect(run.area).toBe(HUB_AREA_ID);
    },
    SESSION_TIMEOUT_MS,
  );

  it(
    'completes every Skyrail quest with the optional legs, then leaves for the hub from the same spot',
    () => {
      const run = playThroughSession(true);
      const areaQuests = getStoryData()
        .quests.filter((q) => q.area === AREA)
        .map((q) => q.id);
      expect(run.respawns).toBe(0);
      expect(run.completed).toEqual(expect.arrayContaining(areaQuests));
      expect(exits(run.events)).toEqual([{ type: 'area/exited', area: AREA, target: HUB_AREA_ID }]);
      expect(run.area).toBe(HUB_AREA_ID);
    },
    SESSION_TIMEOUT_MS,
  );
});
