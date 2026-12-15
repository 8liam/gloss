import {
  AREA_IDS,
  EMPTY_INPUT_FRAME,
  HUB_AREA_ID,
  PHYSICS_TICK_HZ,
  type AreaId,
  type GameEvent,
  type InputFrame,
  type LevelEntity,
  type LevelRoute,
  type LevelSpline,
  type LevelTrigger,
  type Vec3Tuple,
  type Walkthrough,
  type WalkthroughLeg,
  type WalkthroughStep,
} from '../../contracts';
import { Autopilot, type GameSim } from '../../sim';
import { ROUTE_FINISH_RADIUS, ROUTE_GATE_HALF_HEIGHT, ROUTE_RESTART_DISTANCE } from '../../sim/routes/routes.config';
import { FINAL_CHOICE_ID, getStoryData } from '../../story';
import { yawFacing } from '../../../utils/math/angles';
import { distanceXZ } from '../../../utils/math/tuple';
import { MAX_RESTORED_PERCENT } from '../game.config';
import type { GameSession } from '../game-session';
import { feet } from '../interactables';
import { FORK_FINAL_OPTION, FROM_PLAYTHROUGH_OPTION, PLAYTHROUGH, UNLOGGED_EVENTS } from './playthrough.config';
import { PlaythroughError } from './playthrough-error';
import type { AreaReport, DriverOptions, LegReport, PlaythroughTarget } from './playthrough.types';

/** Outcome of driving the autopilot along a spline. */
interface DriveResult {
  readonly ticks: number;
  readonly respawns: number;
}

/**
 * Plays walkthrough legs through a GameSession: the autopilot drives each
 * leg's spline through real physics, then the leg's `then` steps run.
 * Dialogues without a choice are closed as soon as they open, like a player
 * clicking through. Every failure throws a PlaythroughError naming the leg.
 */
export class PlaythroughDriver {
  readonly legs: LegReport[] = [];
  readonly areas = new Map<AreaId, AreaReport>();
  readonly questsCompleted: string[] = [];
  readonly warnings: string[] = [];
  private readonly events: string[] = [];
  private respawned = false;
  private ticks = 0;
  private readonly off: () => void;

  constructor(
    readonly session: GameSession,
    readonly target: PlaythroughTarget,
    private readonly options: DriverOptions = {},
  ) {
    this.off = session.bus.onAny((event) => this.record(event));
  }

  dispose(): void {
    this.off();
  }

  get totalSeconds(): number {
    return this.ticks / PHYSICS_TICK_HZ;
  }

  /** Run the area's legs from its spawn. Optional legs only when `includeOptional`. */
  playLegs(walkthrough: Walkthrough, includeOptional: boolean): void {
    const report = this.areaReport(walkthrough.area);
    report.visits += 1;
    for (const leg of walkthrough.legs) {
      if (leg.optional && !includeOptional) continue;
      if (this.session.state === 'ending') return;
      this.runLeg(walkthrough.area, leg);
    }
  }

  /**
   * Walk out of the current area into its area-exit trigger to `target`, so
   * GameSim emits area/exited and the session switches areas. The path is the
   * level's `exit-<target>` spline when it has one, else a straight line from
   * the player to the trigger. No trigger fails, unless `allowDirectEnter`.
   */
  travel(target: AreaId): void {
    const sim = this.sim();
    const from = sim.level.id;
    if (from === target) return;
    if (!this.session.isUnlocked(target)) this.fail(`cannot enter ${target} from ${from}: area is locked`);
    const exit = sim.level.triggers.find((t) => t.kind === 'area-exit' && t.targetArea === target);
    if (exit) this.walkToExit(sim, exit, target);
    else if (!this.options.allowDirectEnter) this.fail(`${from} has no area-exit trigger to ${target}`);
    else if (this.session.enterArea(target)) this.warnings.push(`${from} has no area-exit trigger to ${target}; entered ${target} directly`);
    if (this.session.area !== target) this.fail(`cannot enter ${target} from ${from}`);
  }

  private walkToExit(sim: GameSim, exit: LevelTrigger, target: AreaId): void {
    const name = `${sim.level.id} exit to ${target}`;
    const splineId = `${PLAYTHROUGH.exitSplinePrefix}${target}`;
    const authored = sim.level.splines.find((s) => s.id === splineId);
    const centre: Vec3Tuple = [(exit.min[0] + exit.max[0]) / 2, exit.min[1], (exit.min[2] + exit.max[2]) / 2];
    const spline: LevelSpline = authored ?? { id: splineId, closed: false, points: [feet(sim), centre] };
    const start = spline.points[0];
    if (!start) return this.fail(`${name}: spline "${spline.id}" has no points`);
    this.assertAtStart(name, sim, start);
    const route: LevelRoute = { id: splineId, kind: 'fast-line', splineId, parSeconds: PLAYTHROUGH.travelSeconds, hints: [] };
    const result = this.drive(name, sim, route, spline, PLAYTHROUGH.travelSeconds, true, () => this.session.sim !== sim);
    if (this.session.sim === sim) this.fail(`${name}: did not reach trigger "${exit.id}" within ${PLAYTHROUGH.travelSeconds}s`);
    this.legs.push({ area: sim.level.id, legId: `travel-${target}`, seconds: result.ticks / PHYSICS_TICK_HZ, respawns: result.respawns, skipped: [] });
  }

  /**
   * Run the autopilot along a spline through `session.step` until `done` or
   * `maxSeconds`. Resyncs after respawns and counts them; a required drive
   * fails past PLAYTHROUGH.maxRequiredLegRespawns.
   */
  private drive(
    name: string,
    sim: GameSim,
    route: LevelRoute,
    spline: LevelSpline,
    maxSeconds: number,
    required: boolean,
    done: () => boolean,
  ): DriveResult {
    const pilot = new Autopilot(route, spline);
    pilot.resync(feet(sim));
    const maxTicks = Math.ceil(maxSeconds * PHYSICS_TICK_HZ);
    let respawns = 0;
    let ticks = 0;
    for (; ticks < maxTicks && !done(); ticks++) {
      this.respawned = false;
      this.tick(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
      if (this.session.sim !== sim) break;
      if (!this.respawned) continue;
      respawns++;
      if (required && respawns > PLAYTHROUGH.maxRequiredLegRespawns)
        this.fail(`${name}: respawned ${respawns} times (limit ${PLAYTHROUGH.maxRequiredLegRespawns})`);
      pilot.resync(feet(sim));
    }
    return { ticks, respawns };
  }

  /** A leg must start near its spline's first point, in XZ and in height. */
  private assertAtStart(name: string, sim: GameSim, start: Vec3Tuple): void {
    const at = feet(sim);
    const away = distanceXZ(at, start);
    if (away > PLAYTHROUGH.legStartTolerance) this.fail(`${name}: player is ${Math.round(away)}u from the spline start`);
    const rise = Math.abs(at[1] - start[1]);
    if (rise > PLAYTHROUGH.legStartHeightTolerance) this.fail(`${name}: player is ${Math.round(rise)}u above or below the spline start`);
  }

  /** One tick through the session, closing any choice-less dialogue the tick opened. */
  tick(frame: InputFrame): void {
    this.session.step(frame);
    this.ticks++;
    const area = this.session.area;
    if (area) this.areaReport(area).seconds += 1 / PHYSICS_TICK_HZ;
    const dialogue = this.session.dialogue();
    if (dialogue && !dialogue.choice) this.session.closeDialogue();
  }

  /** Throw with the current state attached. */
  fail(reason: string): never {
    const sim = this.session.sim;
    const pos = sim ? feet(sim).map((v) => Math.round(v)).join(', ') : 'no sim';
    const objectives = this.session.story
      .activeObjectives()
      .map((a) => `${a.questId} #${a.objectiveIndex} ${JSON.stringify(a.objective)}`);
    throw new PlaythroughError(reason, [
      `area ${this.session.area ?? 'none'} at [${pos}], chapter ${this.session.save.chapter}`,
      `dialogue open: ${this.session.dialogue()?.id ?? 'none'}`,
      ...objectives.map((o) => `active: ${o}`),
      'recent events:',
      ...this.events.map((e) => `  ${e}`),
    ]);
  }

  private sim(): GameSim {
    const sim = this.session.sim;
    if (!sim) return this.fail('no area entered');
    return sim;
  }

  private record(event: GameEvent): void {
    if (event.type === 'player/respawned') this.respawned = true;
    if (event.type === 'quest/completed') this.questsCompleted.push(event.questId);
    if (UNLOGGED_EVENTS.has(event.type)) return;
    this.events.push(`t${this.session.sim?.tick ?? 0} ${JSON.stringify(event)}`);
    if (this.events.length > PLAYTHROUGH.eventLogSize) this.events.shift();
  }

  private areaReport(area: AreaId): AreaReport {
    let report = this.areas.get(area);
    if (!report) {
      report = { area, seconds: 0, visits: 0 };
      this.areas.set(area, report);
    }
    return report;
  }

  private runLeg(area: AreaId, leg: WalkthroughLeg): void {
    const sim = this.sim();
    const name = `${area} leg "${leg.id}"`;
    const spline = sim.level.splines.find((s) => s.id === leg.splineId);
    if (!spline) return this.fail(`${name}: unknown spline "${leg.splineId}"`);
    const start = spline.points[0];
    const end = spline.closed ? start : spline.points[spline.points.length - 1];
    if (!start || !end) return this.fail(`${name}: spline "${spline.id}" has no points`);
    for (const h of leg.hints)
      if (h.at >= spline.points.length) this.fail(`${name}: hint ${h.action}@${h.at} is past the last spline point`);
    this.assertAtStart(name, sim, start);

    const route: LevelRoute = { id: leg.id, kind: 'fast-line', splineId: spline.id, parSeconds: leg.maxSeconds, hints: leg.hints };
    const mustLeave = distanceXZ(start, end) < ROUTE_RESTART_DISTANCE;
    let left = false;
    const arrived = (): boolean => {
      const at = feet(sim);
      if (distanceXZ(at, start) >= ROUTE_RESTART_DISTANCE) left = true;
      return (left || !mustLeave) && distanceXZ(at, end) <= ROUTE_FINISH_RADIUS && Math.abs(at[1] - end[1]) <= ROUTE_GATE_HALF_HEIGHT;
    };
    const { ticks, respawns } = this.drive(name, sim, route, spline, leg.maxSeconds, !leg.optional, arrived);
    if (this.session.sim !== sim) this.fail(`${name}: left the area mid-leg (legs must stay inside their area)`);
    if (!arrived()) this.fail(`${name}: did not reach the spline end within ${leg.maxSeconds}s`);

    const skipped: string[] = [];
    for (const step of leg.then) {
      if (this.session.state === 'ending') break;
      const note = this.runStep(name, step);
      if (note) skipped.push(note);
    }
    this.legs.push({ area, legId: leg.id, seconds: ticks / PHYSICS_TICK_HZ, respawns, skipped });
  }

  /** Runs one then-step. Returns a note when the step had nothing to do. */
  private runStep(name: string, step: WalkthroughStep): string | null {
    switch (step.kind) {
      case 'interact':
        return this.interact(name, step.entityId);
      case 'choose':
        return this.choose(name, step.choiceId, step.option);
      case 'wait': {
        const yaw = this.sim().player.yaw;
        const ticks = Math.round(step.seconds * PHYSICS_TICK_HZ);
        for (let i = 0; i < ticks; i++) this.tick({ ...EMPTY_INPUT_FRAME, yaw });
        return null;
      }
    }
  }

  private interact(name: string, entityId: string): string | null {
    const sim = this.sim();
    const entity = sim.level.entities.find((e) => e.id === entityId);
    if (!entity) return this.fail(`${name}: no entity "${entityId}"`);
    this.walkTo(entity);
    const near = this.session.nearbyInteractable();
    if (near === null && entity.type === 'npc') return `interact ${entityId}: nothing to say`;
    if (near?.entityId !== entityId)
      return this.fail(`${name}: interact "${entityId}" not in range (nearest: ${near?.entityId ?? 'none'})`);
    const yaw = sim.player.yaw;
    this.tick({ ...EMPTY_INPUT_FRAME, yaw, interact: true });
    this.tick({ ...EMPTY_INPUT_FRAME, yaw });
    return null;
  }

  /** Walk straight at an entity until close enough or out of time. */
  private walkTo(entity: LevelEntity): void {
    const sim = this.sim();
    const maxTicks = Math.ceil(PLAYTHROUGH.approachSeconds * PHYSICS_TICK_HZ);
    for (let i = 0; i < maxTicks; i++) {
      const at = feet(sim);
      const dx = entity.position[0] - at[0];
      const dz = entity.position[2] - at[2];
      if (Math.hypot(dx, dz) <= PLAYTHROUGH.approachDistance) return;
      this.tick({ ...EMPTY_INPUT_FRAME, forward: true, yaw: yawFacing(dx, dz) });
    }
  }

  private choose(name: string, choiceId: string, option: string): string | null {
    const choice = this.session.dialogue()?.choice;
    if (choice?.choiceId !== choiceId) {
      if (this.session.save.choices[choiceId] !== undefined) return `choose ${choiceId}: already made`;
      return this.fail(`${name}: no open dialogue offers choice "${choiceId}"`);
    }
    const final = choiceId === FINAL_CHOICE_ID;
    if (final && this.target === 'fork') this.assertForkReady(name);
    if (option === FROM_PLAYTHROUGH_OPTION && !final)
      return this.fail(`${name}: choice "${choiceId}" needs an explicit option; "${FROM_PLAYTHROUGH_OPTION}" is only for the final choice`);
    const value = option === FROM_PLAYTHROUGH_OPTION ? this.finalOption() : option;
    if (!this.session.choose(choiceId, value)) this.fail(`${name}: option "${option}" is not offered by "${choiceId}"`);
    return null;
  }

  private finalOption(): string {
    return this.target === 'fork' ? FORK_FINAL_OPTION : this.target;
  }

  /** Fork needs every area at 100% and every fish before the final choice. Say what is missing. */
  private assertForkReady(name: string): void {
    const save = this.session.save;
    const areas = AREA_IDS.filter((a) => (save.areas[a]?.restoredPercent ?? 0) < MAX_RESTORED_PERCENT).map(
      (a) => `${a} at ${Math.floor(save.areas[a]?.restoredPercent ?? 0)}%`,
    );
    const fish = getStoryData()
      .fish.map((f) => f.id)
      .filter((id) => !save.fish.includes(id));
    if (areas.length || fish.length)
      this.fail(`${name}: fork is out of reach before the final choice. Areas: ${areas.join(', ') || 'ok'}. Missing fish: ${fish.join(', ') || 'none'}`);
  }
}

/** The hub, then every area in the order its main quest's chapter comes up. */
export function chapterOrder(): AreaId[] {
  const mains = getStoryData()
    .quests.filter((q) => q.kind === 'main')
    .slice()
    .sort((a, b) => a.chapter - b.chapter)
    .map((q) => q.area);
  return [...new Set<AreaId>([HUB_AREA_ID, ...mains])];
}

/** The main quest of an area, by story data. */
export function mainQuestOf(area: AreaId): string | undefined {
  return getStoryData().quests.find((q) => q.kind === 'main' && q.area === area)?.id;
}
