import { beforeAll, describe, expect, it } from 'vitest';
import {
  createEmptySave,
  EMPTY_INPUT_FRAME,
  EventBus,
  LevelSchema,
  WalkthroughSchema,
  type GameEvent,
  type LevelRoute,
  type SaveData,
  type Vec3Tuple,
  type WalkthroughLeg,
  type WalkthroughStep,
} from '../../../src/lib/contracts';
import { Autopilot, GameSim } from '../../../src/lib/sim';
import { FINAL_CHOICE_ID, getStoryData, StoryRuntime } from '../../../src/lib/story';
import { PLAYTHROUGH } from '../../../src/lib/game/playthrough/playthrough.config';
import { ROUTE_FINISH_RADIUS, ROUTE_GATE_HALF_HEIGHT, ROUTE_RESTART_DISTANCE } from '../../../src/lib/sim/routes/routes.config';
import { yawFacing } from '../../../src/utils/math/angles';
import { distanceXZ } from '../../../src/utils/math/tuple';
import { level } from '../../../src/levels/the-cloud/the-cloud.level';
import { TC_LEG_SECONDS, TC_ROUTES } from '../../../src/levels/the-cloud/the-cloud.config';
import { walkthrough } from '../../../src/levels/the-cloud/the-cloud.walkthrough';

/**
 * Plays the Cloud's walkthrough through real physics in one sim, legs in
 * order, the way the headless full-game playthrough does: a leg must start
 * near the player, the autopilot drives its spline until the player is in the
 * end gate, then its steps run. A leg fails on timeout or on any respawn.
 * A StoryRuntime listens on the same bus with a chapter 5 save, so the test
 * proves the quests really complete, not only that the legs arrive.
 * Interact and choose steps emit what the dialogue box and session would.
 */

const TICK_HZ = 64;
/** An interact step walks straight at the entity until this close (XZ). */
const INTERACT_DISTANCE = 40;
const INTERACT_WALK_SECONDS = 8;
/** gloss restored needed before Pip's confession counts (main-the-cloud restore objective). */
const RESTORE_BEFORE_CONFESSION = 50;
const CHAPTER = 5;
/** What 'from-playthrough' answers in this test. */
const FINAL_OPTION = 'archive';
const FULL_RESTORE = 100;

/** A save that has just finished chapter 4: every earlier main quest done, the Cloud unlocked. */
function chapterFiveSave(): SaveData {
  const save = createEmptySave();
  save.chapter = CHAPTER;
  for (const quest of getStoryData().quests) if (quest.kind === 'main' && quest.chapter < CHAPTER) save.quests[quest.id] = 'completed';
  save.areas['the-cloud'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
  return save;
}

type Feet = [number, number, number];

interface Playthrough {
  readonly events: GameEvent[];
  /** restoredPercent at each trigger entry, by trigger id. */
  readonly restoredAtTrigger: Map<string, number>;
  readonly legSeconds: Map<string, number>;
  readonly save: SaveData;
}

function play(includeOptional: boolean): Playthrough {
  const lvl = LevelSchema.parse(level);
  const wt = WalkthroughSchema.parse(walkthrough);
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  const save = chapterFiveSave();
  const story = new StoryRuntime(save, bus, { autoEndDialogue: true });
  const game = new GameSim(lvl, bus);
  const restoredAtTrigger = new Map<string, number>();
  const legSeconds = new Map<string, number>();
  bus.onAny((e) => {
    if (e.type === 'trigger/entered') restoredAtTrigger.set(e.triggerId, game.glossField.restoredPercent);
  });
  const feet = (): Feet => [game.player.origin.x, game.player.origin.y, game.player.origin.z];

  const runLeg = (leg: WalkthroughLeg): void => {
    const spline = lvl.splines.find((s) => s.id === leg.splineId);
    if (!spline) throw new Error(`leg ${leg.id}: unknown spline ${leg.splineId}`);
    const start = spline.points[0];
    const end = spline.points[spline.points.length - 1];
    if (!start || !end) throw new Error(`leg ${leg.id}: empty spline`);
    // Same tolerances as the playthrough driver.
    expect(distanceXZ(feet(), start), `leg ${leg.id} starts near the player`).toBeLessThanOrEqual(PLAYTHROUGH.legStartTolerance);
    expect(Math.abs(feet()[1] - start[1]), `leg ${leg.id} starts level with the player`).toBeLessThanOrEqual(PLAYTHROUGH.legStartHeightTolerance);

    const route: LevelRoute = { id: leg.id, kind: 'fast-line', splineId: spline.id, parSeconds: leg.maxSeconds, hints: leg.hints };
    const pilot = new Autopilot(route, spline);
    pilot.resync(feet());
    const mustLeave = distanceXZ(start, end) < ROUTE_RESTART_DISTANCE;
    let left = false;
    const respawnsBefore = events.filter((e) => e.type === 'player/respawned').length;
    const maxTicks = Math.ceil(leg.maxSeconds * TICK_HZ);
    let ticks = 0;
    for (; ticks < maxTicks; ticks++) {
      const at = feet();
      if (distanceXZ(at, start) >= ROUTE_RESTART_DISTANCE) left = true;
      const arrived = distanceXZ(at, end) <= ROUTE_FINISH_RADIUS && Math.abs(at[1] - end[1]) <= ROUTE_GATE_HALF_HEIGHT;
      if ((left || !mustLeave) && arrived) break;
      game.step(pilot.next({ snapshot: game.snapshot(), surfNormal: game.surfNormal(), ladderFacing: game.ladderFacing(), ladderTop: game.ladderTop() }));
    }
    const respawns = events.filter((e) => e.type === 'player/respawned').length - respawnsBefore;
    const recent = events
      .filter((e) => !['gloss/changed', 'player/jumped', 'player/landed'].includes(e.type))
      .slice(-8)
      .map((e) => JSON.stringify(e))
      .join('\n');
    expect(respawns, `leg ${leg.id} fell or was flattened:\n${recent}`).toBe(0);
    expect(ticks, `leg ${leg.id} reached ${end.join(', ')} within ${leg.maxSeconds}s (at ${feet().map(Math.round).join(', ')})`).toBeLessThan(maxTicks);
    legSeconds.set(leg.id, ticks / TICK_HZ);
    for (const step of leg.then) runStep(leg, step);
  };

  const runStep = (leg: WalkthroughLeg, step: WalkthroughStep): void => {
    const yaw = game.player.yaw;
    switch (step.kind) {
      case 'interact': {
        const entity = lvl.entities.find((e) => e.id === step.entityId);
        if (!entity) throw new Error(`leg ${leg.id}: no entity ${step.entityId}`);
        const target: Vec3Tuple = entity.position;
        for (let i = 0; i < INTERACT_WALK_SECONDS * TICK_HZ && distanceXZ(feet(), target) > INTERACT_DISTANCE; i++)
          game.step({ ...EMPTY_INPUT_FRAME, forward: true, yaw: yawFacing(target[0] - feet()[0], target[2] - feet()[2]) });
        expect(distanceXZ(feet(), target), `leg ${leg.id}: walked to ${step.entityId}`).toBeLessThanOrEqual(INTERACT_DISTANCE);
        game.step({ ...EMPTY_INPUT_FRAME, yaw: game.player.yaw, interact: true });
        // NPCs are not sim interactables; the session emits their talk event.
        if (entity.type === 'npc' && entity.dialogueId) bus.emit({ type: 'interact', entityId: entity.id, event: `talk:${entity.dialogueId}` });
        game.step({ ...EMPTY_INPUT_FRAME, yaw: game.player.yaw });
        return;
      }
      case 'wait':
        for (let i = 0; i < Math.round(step.seconds * TICK_HZ); i++) game.step({ ...EMPTY_INPUT_FRAME, yaw });
        return;
      case 'choose':
        expect(story.playingDialogue()?.choice?.choiceId, `leg ${leg.id}: a dialogue offers ${step.choiceId}`).toBe(step.choiceId);
        bus.emit({
          type: 'choice/made',
          choiceId: step.choiceId,
          option: step.option === 'from-playthrough' && step.choiceId === FINAL_CHOICE_ID ? FINAL_OPTION : step.option,
        });
        return;
    }
  };

  for (const leg of wt.legs) if (includeOptional || !leg.optional) runLeg(leg);
  // After the ending: walk from the council to the lift home on the driver's exit spline. Not a walkthrough leg, because the choice ends the game.
  runLeg({ id: 'tc-lift-home', splineId: `${PLAYTHROUGH.exitSplinePrefix}lagoon-key`, hints: [], maxSeconds: TC_LEG_SECONDS.exit, optional: false, then: [] });
  story.dispose();
  return { events, restoredAtTrigger, legSeconds, save };
}

/** Index of the first event matching, or -1. */
function indexOf(events: readonly GameEvent[], match: (e: GameEvent) => boolean): number {
  return events.findIndex(match);
}

function storyOrder(events: readonly GameEvent[]): number[] {
  return [
    indexOf(events, (e) => e.type === 'trigger/entered' && e.triggerId === 'tc-ascent'),
    indexOf(events, (e) => e.type === 'route/finished' && e.routeId === TC_ROUTES.gauntlet),
    indexOf(events, (e) => e.type === 'trigger/entered' && e.triggerId === 'tc-server-hall'),
    indexOf(events, (e) => e.type === 'area/exited' && e.target === 'lagoon-key'),
  ];
}

describe('the-cloud walkthrough', () => {
  it('has required main-story legs and optional side legs', () => {
    const wt = WalkthroughSchema.parse(walkthrough);
    expect(wt.legs.filter((l) => !l.optional).map((l) => l.id)).toEqual(['tc-climb', 'tc-run-the-gauntlet']);
    expect(wt.legs[0]?.id).toBe('tc-packet-stream');
    expect(wt.legs.filter((l) => l.optional).map((l) => l.id)).toEqual(['tc-packet-stream']);
    const steps = wt.legs.flatMap((l) => l.then);
    expect(steps).toContainEqual({ kind: 'choose', choiceId: 'final-choice', option: 'from-playthrough' });
  });

  for (const includeOptional of [false, true]) {
    describe(includeOptional ? 'every leg (100% run)' : 'main-story legs only', () => {
      let result: Playthrough = { events: [], restoredAtTrigger: new Map(), legSeconds: new Map(), save: createEmptySave() };
      beforeAll(() => {
        result = play(includeOptional);
      });

      it('plays every leg to its spline end without falling', () => {
        const wt = WalkthroughSchema.parse(walkthrough);
        expect([...result.legSeconds.keys()]).toEqual([...wt.legs.filter((l) => includeOptional || !l.optional).map((l) => l.id), 'tc-lift-home']);
      });

      it('hits the main quest beats in story order and leaves for Lagoon Key last', () => {
        const order = storyOrder(result.events);
        for (const i of order) expect(i).toBeGreaterThanOrEqual(0);
        expect([...order].sort((a, b) => a - b)).toEqual(order);
      });

      it('plays Pip\'s confession from the tc-server-hall trigger itself, never a hand-sent talk event', () => {
        const entered = indexOf(result.events, (e) => e.type === 'trigger/entered' && e.triggerId === 'tc-server-hall');
        expect(result.events[entered]).toMatchObject({ event: 'talk:pip-confession' });
        const ended = indexOf(result.events, (e) => e.type === 'dialogue/ended' && e.dialogueId === 'pip-confession');
        expect(ended).toBeGreaterThan(entered);
        expect(result.events.slice(entered + 1, ended).some((e) => e.type === 'dialogue/line' && e.speaker === 'pip')).toBe(true);
        expect(result.events.some((e) => e.type === 'interact' && e.event === 'talk:pip-confession')).toBe(false);
      });

      it('has repainted half the flattened floors before Pip confesses', () => {
        expect(result.restoredAtTrigger.get('tc-server-hall') ?? 0).toBeGreaterThanOrEqual(RESTORE_BEFORE_CONFESSION);
      });

      it('completes main-the-cloud and reaches the chosen ending', () => {
        const completed = result.events.flatMap((e) => (e.type === 'quest/completed' ? [e.questId] : []));
        expect(completed).toContain('main-the-cloud');
        expect(result.events).toContainEqual({ type: 'ending/reached', ending: FINAL_OPTION });
      });

      it('restores the whole area in one pass, so the Fork ending stays reachable', () => {
        const full = result.events.findIndex((e) => e.type === 'area/restored' && e.percent === FULL_RESTORE);
        const chosen = result.events.findIndex((e) => e.type === 'choice/made');
        expect(full).toBeGreaterThanOrEqual(0);
        expect(full).toBeLessThan(chosen);
        expect(result.save.areas['the-cloud']?.restoredPercent).toBe(FULL_RESTORE);
      });

      it('never touches a Flattener', () => {
        expect(result.events.filter((e) => e.type === 'flattener/touched')).toHaveLength(0);
      });

      if (includeOptional) {
        it('finishes the packet stream and catches the wallpaper', () => {
          expect(result.events).toContainEqual(expect.objectContaining({ type: 'route/finished', routeId: TC_ROUTES.packets }));
          expect(result.events).toContainEqual({ type: 'collectible/found', kind: 'wallpaper', itemId: 'cloud-interior' });
          expect(result.events).toContainEqual({ type: 'quest/completed', questId: 'tc-wallpaper-cloud-interior' });
        });
      }
    });
  }
});
