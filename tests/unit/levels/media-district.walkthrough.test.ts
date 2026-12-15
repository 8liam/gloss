import { describe, expect, it } from 'vitest';
import {
  EMPTY_INPUT_FRAME,
  EventBus,
  LevelSchema,
  PHYSICS_TICK_HZ,
  WalkthroughSchema,
  type GameEvent,
  type InputFrame,
  type LevelRoute,
  type Vec3Tuple,
  type WalkthroughLeg,
} from '../../../src/lib/contracts';
import { Autopilot, GameSim } from '../../../src/lib/sim';
import { level as levelInput } from '../../../src/levels/media-district/media-district.level';
import { walkthrough as walkthroughInput } from '../../../src/levels/media-district/media-district.walkthrough';
import { MD_LEG_SECONDS } from '../../../src/levels/media-district/media-district.config';

/** A leg is done within this XZ distance (and LEG_END_Y) of its last spline point. */
const LEG_END_XZ = 64;
const LEG_END_Y = 128;
/**
 * A leg whose spline is longer than LEG_LOOP_LENGTH can only end after the
 * player got LEG_ARM_DISTANCE from its end, so a loop leg (end on its start)
 * doesn't end on its first tick.
 */
const LEG_ARM_DISTANCE = 384;
const LEG_LOOP_LENGTH = 2 * LEG_ARM_DISTANCE;
/** An interact step must happen this close to its NPC (hull centre to entity). */
const TALK_RANGE = 128;
/** Restore objective of main-media-blackout. */
const MAIN_RESTORE_PERCENT = 60;
/** Restored percent at the end of each main leg, as docs/levels/media-district.md quotes it ("Gloss field"). */
const DOC_RESTORE_PERCENT = { repaint: 74, uplink: 86 } as const;
/** Allowed drift between the doc's figures and the measured ones (percentage points). */
const DOC_RESTORE_MARGIN = 2;

interface LegResult {
  readonly id: string;
  readonly optional: boolean;
  readonly reached: boolean;
  readonly seconds: number;
  readonly maxSeconds: number;
  readonly respawns: number;
  readonly events: readonly GameEvent[];
  readonly talkDistances: readonly { entityId: string; distance: number }[];
  readonly restoredAtEnd: number;
}

const level = LevelSchema.parse(levelInput);
const walkthrough = WalkthroughSchema.parse(walkthroughInput);
/** The playthrough driver walks `exit-lagoon-key` after the legs; this test drives it the same way. */
const EXIT_LEG: WalkthroughLeg = { id: 'exit', splineId: 'exit-lagoon-key', maxSeconds: MD_LEG_SECONDS.short, optional: false, hints: [], then: [] };

function origin(sim: GameSim): Vec3Tuple {
  const o = sim.player.origin;
  return [o.x, o.y, o.z];
}

function step(sim: GameSim, frame: InputFrame): void {
  sim.step(frame);
}

function runLeg(sim: GameSim, leg: WalkthroughLeg, events: GameEvent[]): LegResult {
  const spline = level.splines.find((s) => s.id === leg.splineId);
  if (!spline) throw new Error(`leg ${leg.id}: unknown spline ${leg.splineId}`);
  for (const h of leg.hints) if (h.at >= spline.points.length) throw new Error(`leg ${leg.id}: hint ${h.action}@${h.at} past the spline end`);
  const route: LevelRoute = { id: leg.id, kind: 'speedrun', splineId: leg.splineId, parSeconds: leg.maxSeconds, hints: leg.hints };
  const pilot = new Autopilot(route, spline);
  const end = spline.points[spline.points.length - 1] ?? [0, 0, 0];
  const first = events.length;
  pilot.resync(origin(sim));
  const maxTicks = Math.ceil(leg.maxSeconds * PHYSICS_TICK_HZ);
  let ticks = 0;
  const length = spline.points.reduce((sum, p, i) => {
    const q = spline.points[i - 1];
    return q ? sum + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) : sum;
  }, 0);
  let armed = length < LEG_LOOP_LENGTH;
  let reached = false;
  while (ticks < maxTicks) {
    const p = origin(sim);
    const xz = Math.hypot(p[0] - end[0], p[2] - end[2]);
    if (xz > LEG_ARM_DISTANCE) armed = true;
    if (armed && xz <= LEG_END_XZ && Math.abs(p[1] - end[1]) <= LEG_END_Y) {
      reached = true;
      break;
    }
    const before = events.length;
    step(sim, pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
    if (events.slice(before).some((e) => e.type === 'player/respawned')) pilot.resync(origin(sim));
    ticks++;
  }
  const seconds = ticks / PHYSICS_TICK_HZ;
  const talkDistances: { entityId: string; distance: number }[] = [];
  for (const s of leg.then) {
    if (s.kind === 'interact') {
      const entity = level.entities.find((e) => e.id === s.entityId);
      const centre = origin(sim);
      centre[1] += 36;
      const distance = entity ? Math.hypot(...entity.position.map((v, i) => v - (centre[i] ?? 0))) : Infinity;
      talkDistances.push({ entityId: s.entityId, distance });
      step(sim, { ...EMPTY_INPUT_FRAME, yaw: sim.player.yaw, interact: true });
    } else if (s.kind === 'wait') {
      for (let i = 0; i < Math.round(s.seconds * PHYSICS_TICK_HZ); i++) step(sim, { ...EMPTY_INPUT_FRAME, yaw: sim.player.yaw });
    }
  }
  const legEvents = events.slice(first);
  return {
    id: leg.id,
    optional: leg.optional,
    reached,
    seconds,
    maxSeconds: leg.maxSeconds,
    respawns: legEvents.filter((e) => e.type === 'player/respawned').length,
    events: legEvents,
    talkDistances,
    restoredAtEnd: sim.glossField.restoredPercent,
  };
}

function play(legs: readonly WalkthroughLeg[]): { results: LegResult[]; events: GameEvent[] } {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  const sim = new GameSim(level, bus);
  return { results: legs.map((leg) => runLeg(sim, leg, events)), events };
}

function report(results: readonly LegResult[]): string {
  return results
    .map(
      (r) =>
        `${r.optional ? 'opt' : 'req'} ${r.id}: ${r.reached ? 'ok' : 'FAIL'} ${r.seconds.toFixed(2)}s / ${r.maxSeconds}s, ` +
        `respawns ${r.respawns}, hunts ${r.events.filter((e) => e.type === 'flattener/hunting').length}, touches ${r.events.filter((e) => e.type === 'flattener/touched').length}, restored ${r.restoredAtEnd.toFixed(1)}%`,
    )
    .join('\n');
}

const triggersOf = (events: readonly GameEvent[]): string[] =>
  events.flatMap((e) => (e.type === 'trigger/entered' ? [e.triggerId] : []));

/**
 * main-media-blackout: reach md-arrival, talk to Plain and Dash, restore 60%,
 * reach md-uplink. The sim announces restoring only at its milestones, so an
 * area/restored event of at least 60 must come before the first md-uplink entry.
 */
function expectMainStoryOrder(events: readonly GameEvent[]): void {
  const at = (match: (e: GameEvent) => boolean): number => events.findIndex(match);
  const arrival = at((e) => e.type === 'trigger/entered' && e.triggerId === 'md-arrival');
  const restored = at((e) => e.type === 'area/restored' && e.percent >= MAIN_RESTORE_PERCENT);
  const uplink = at((e) => e.type === 'trigger/entered' && e.triggerId === 'md-uplink');
  expect(arrival, 'md-arrival').toBeGreaterThanOrEqual(0);
  expect(restored, 'restore announced').toBeGreaterThan(arrival);
  expect(uplink, 'md-uplink after the restore').toBeGreaterThan(restored);
}

describe('media-district walkthrough, every leg', () => {
  const { results, events } = play([...walkthrough.legs, EXIT_LEG]);
  console.log(`[media-district] full walkthrough\n${report(results)}`);

  it('reaches every leg end within its time without a respawn', () => {
    for (const r of results) {
      expect(r.reached, `${r.id}\n${report(results)}`).toBe(true);
      expect(r.respawns, `${r.id} respawned`).toBe(0);
    }
  });

  it('talks to every NPC from close by', () => {
    for (const r of results) for (const t of r.talkDistances) expect(t.distance, `${r.id} -> ${t.entityId}`).toBeLessThanOrEqual(TALK_RANGE);
  });

  it('hits the story triggers in order, with the 60% restore announced before the uplink', () => {
    expectMainStoryOrder(events);
    const uplinkLeg = results.find((r) => r.id === 'uplink');
    expect(triggersOf(uplinkLeg?.events ?? [])).toContain('md-uplink');
  });

  it('clears every skill gate and finds every collectible on the side tour', () => {
    const order = triggersOf(events);
    for (const gate of ['md-photo-slideshow-catwalk', 'md-captain-gap', 'md-media-dusk-ledge', 'md-lens-flare-angelfish-ledge'])
      expect(order, gate).toContain(gate);
    const found = events.flatMap((e) => (e.type === 'collectible/found' ? [e.itemId] : []));
    expect(found.sort()).toEqual(['captain', 'lens-flare-angelfish', 'media-dusk', 'photo-slideshow']);
    expect(events.some((e) => e.type === 'orb/delivered' && e.deliveryId === 'md-breaking-news')).toBe(true);
    expect(events.some((e) => e.type === 'route/finished' && e.routeId === 'md-headline-loop')).toBe(true);
  });

  it('leaves for Lagoon Key at the end', () => {
    const exits = events.filter((e) => e.type === 'area/exited');
    expect(exits).toEqual([{ type: 'area/exited', area: 'media-district', target: 'lagoon-key' }]);
  });
});

describe('media-district walkthrough, main story only', () => {
  const { results, events } = play([...walkthrough.legs.filter((leg) => !leg.optional), EXIT_LEG]);
  console.log(`[media-district] main legs only\n${report(results)}`);

  it('reaches every required leg end and the exit without side content', () => {
    for (const r of results) {
      expect(r.reached, `${r.id}\n${report(results)}`).toBe(true);
      expect(r.respawns, `${r.id} respawned`).toBe(0);
    }
    expect(events.some((e) => e.type === 'area/exited')).toBe(true);
    expectMainStoryOrder(events);
  });

  it('restores what the level doc says', () => {
    for (const [legId, percent] of Object.entries(DOC_RESTORE_PERCENT)) {
      const restored = results.find((r) => r.id === legId)?.restoredAtEnd ?? -Infinity;
      expect(Math.abs(restored - percent), `${legId} restored ${restored.toFixed(1)}%, doc says ${percent}%`).toBeLessThanOrEqual(DOC_RESTORE_MARGIN);
    }
  });
});
