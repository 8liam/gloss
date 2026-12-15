import { describe, expect, it } from 'vitest';
import {
  EMPTY_INPUT_FRAME,
  EventBus,
  LevelSchema,
  PHYSICS_TICK_HZ,
  type GameEvent,
  type LevelRoute,
  type LevelSpline,
} from '../../../src/lib/contracts';
import { Autopilot, GameSim, createAutopilot, runAutopilot } from '../../../src/lib/sim';
import { level as levelInput } from '../../../src/levels/media-district/media-district.level';

const level = LevelSchema.parse(levelInput);
/** Run limit for any single route (seconds). */
const MAX_SECONDS = 90;
/** A route must beat its par by at least this share of the par, so geometry drift shows up before a fail. */
const PAR_MARGIN = 0.1;

interface Run {
  readonly sim: GameSim;
  readonly events: GameEvent[];
}

function start(checkpointId?: string): Run {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  return { sim: new GameSim(level, bus, checkpointId ? { checkpointId } : {}), events };
}

const ofType = <T extends GameEvent['type']>(events: readonly GameEvent[], type: T): Extract<GameEvent, { type: T }>[] =>
  events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

function par(routeId: string): number {
  const route = level.routes.find((r) => r.id === routeId);
  if (!route) throw new Error(`no route ${routeId}`);
  return route.parSeconds;
}

/** Drives a pilot until `done` or the time runs out. Returns seconds driven. */
function drive(run: Run, pilot: Autopilot, done: () => boolean, maxSeconds = MAX_SECONDS): number {
  const { sim, events } = run;
  pilot.resync([sim.player.origin.x, sim.player.origin.y, sim.player.origin.z]);
  let ticks = 0;
  while (ticks < maxSeconds * PHYSICS_TICK_HZ && !done()) {
    const before = events.length;
    sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
    if (events.slice(before).some((e) => e.type === 'player/respawned'))
      pilot.resync([sim.player.origin.x, sim.player.origin.y, sim.player.origin.z]);
    ticks++;
  }
  return ticks / PHYSICS_TICK_HZ;
}

describe('media-district fast line', () => {
  const run = start();
  const result = runAutopilot(run.sim, 'md-fast-line', { maxSeconds: MAX_SECONDS });
  console.log(`[media-district] md-fast-line ${result.seconds.toFixed(2)}s / par ${par('md-fast-line')}s, top speed ${result.maxSpeed.toFixed(0)} u/s`);

  it('finishes under par with margin, through real physics', () => {
    expect(result.finished, result.log.join('\n')).toBe(true);
    expect(result.seconds).toBeLessThan(par('md-fast-line') * (1 - PAR_MARGIN));
    expect(ofType(run.events, 'player/respawned')).toHaveLength(0);
    expect(ofType(run.events, 'flattener/touched')).toHaveLength(0);
  });

  it('needs surf, bhop and crouch-jump together', () => {
    expect(ofType(run.events, 'player/surf-start').length).toBeGreaterThan(0);
    expect(ofType(run.events, 'player/jumped').length).toBeGreaterThan(12);
    expect(result.maxSpeed).toBeGreaterThan(700);
    expect(result.log.some((l) => l.includes('hint crouch-jump'))).toBe(true);
  });

  it('passes the arrival and finishes on the uplink', () => {
    const triggers = ofType(run.events, 'trigger/entered').map((e) => e.triggerId);
    expect(triggers[0]).toBe('md-arrival');
    expect(triggers).toContain('md-uplink');
  });
});

describe("media-district headline loop (Dash's time trial)", () => {
  const run = start('cp-dash');
  const result = runAutopilot(run.sim, 'md-headline-loop', { maxSeconds: MAX_SECONDS });
  console.log(`[media-district] md-headline-loop ${result.seconds.toFixed(2)}s / par ${par('md-headline-loop')}s, top speed ${result.maxSpeed.toFixed(0)} u/s`);

  it('finishes the loop under par with margin', () => {
    expect(result.finished, result.log.join('\n')).toBe(true);
    expect(result.seconds).toBeLessThan(par('md-headline-loop') * (1 - PAR_MARGIN));
    expect(ofType(run.events, 'player/respawned')).toHaveLength(0);
  });

  it('is a bhop loop: no surf, many hops', () => {
    expect(ofType(run.events, 'player/surf-start')).toHaveLength(0);
    expect(ofType(run.events, 'player/jumped').length).toBeGreaterThan(10);
  });
});

describe('media-district breaking-news delivery', () => {
  const run = start('cp-anchor');
  const pilot = createAutopilot(run.sim, 'md-breaking-news');
  const delivered = (): Extract<GameEvent, { type: 'orb/delivered' }> | undefined => ofType(run.events, 'orb/delivered')[0];
  drive(run, pilot, () => delivered() !== undefined);
  const seconds = delivered()?.seconds ?? Infinity;
  console.log(`[media-district] md-breaking-news ${seconds.toFixed(2)}s / par ${par('md-breaking-news')}s`);

  it('picks up the bulletin and delivers it under par with margin', () => {
    expect(ofType(run.events, 'orb/picked-up')).toEqual([{ type: 'orb/picked-up', deliveryId: 'md-breaking-news' }]);
    expect(delivered()?.deliveryId).toBe('md-breaking-news');
    expect(seconds).toBeLessThan(par('md-breaking-news') * (1 - PAR_MARGIN));
    expect(ofType(run.events, 'player/respawned')).toHaveLength(0);
  });
});

describe('media-district skill gates', () => {
  it('the Captain gap turns away a runner: run speed off the edge falls short', () => {
    const run = start('cp-captain');
    const spline: LevelSpline = {
      id: 'test-captain-runner',
      closed: false,
      points: [
        [5248, -504, 384],
        [5248, -504, 256],
        [5248, -504, -2040],
        [5248, -1272, -3008],
      ],
    };
    const route: LevelRoute = {
      id: 'test-captain-runner',
      kind: 'speedrun',
      splineId: spline.id,
      parSeconds: 1,
      hints: [
        { at: 1, action: 'release-jump' },
        { at: 2, action: 'jump' },
      ],
    };
    drive(run, new Autopilot(route, spline), () => ofType(run.events, 'player/respawned').length > 0, 30);
    expect(ofType(run.events, 'player/respawned')[0]?.checkpointId).toBe('cp-captain');
    expect(ofType(run.events, 'trigger/entered').map((e) => e.triggerId)).not.toContain('md-captain-gap');
  });

  it('every gate trigger sits past its skill: surf ledges float above anything walkable nearby', () => {
    const trigger = (id: string) => level.triggers.find((t) => t.id === id);
    const lid = trigger('md-lens-flare-angelfish-ledge');
    const dusk = trigger('md-media-dusk-ledge');
    // Low Feed floor is 128 under the lid and 896 under the frame: past any jump (crouch-jump tops out at 74.8u).
    expect((lid?.min[1] ?? 0) - -512).toBeGreaterThan(75);
    expect((dusk?.min[1] ?? 0) - -512).toBeGreaterThan(75);
  });
});

describe('media-district Flatteners punish stopping', () => {
  it('standing still on Captain island gets struck twice and sent back', () => {
    const { sim, events } = start('cp-island');
    for (let i = 0; i < 12 * PHYSICS_TICK_HZ; i++) sim.step({ ...EMPTY_INPUT_FRAME, yaw: sim.player.yaw });
    expect(ofType(events, 'flattener/touched').map((e) => e.strike)).toEqual([1, 2]);
    expect(ofType(events, 'player/respawned')).toHaveLength(1);
  });
});
