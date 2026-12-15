import { describe, expect, it } from 'vitest';
import {
  EMPTY_INPUT_FRAME,
  EventBus,
  LevelSchema,
  PHYSICS_TICK_HZ,
  type GameEvent,
  type InputFrame,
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
/** The lid stand-still test stops this close (XZ) to the angelfish leg end. */
const LID_STOP_XZ = 64;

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

/**
 * Drives a pilot until `done` or the time runs out. Returns seconds driven.
 * `frame` can rewrite each pilot frame, e.g. to hold walk.
 */
function drive(run: Run, pilot: Autopilot, done: () => boolean, maxSeconds = MAX_SECONDS, frame: (f: InputFrame) => InputFrame = (f) => f): number {
  const { sim, events } = run;
  pilot.resync([sim.player.origin.x, sim.player.origin.y, sim.player.origin.z]);
  let ticks = 0;
  while (ticks < maxSeconds * PHYSICS_TICK_HZ && !done()) {
    const before = events.length;
    sim.step(frame(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() })));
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

/** The runner's closest pass to the catwalk Flattener must stay this far over its touch radius (40). */
const CATWALK_CLEARANCE = 100;
/** Hull centre height over the player origin. */
const HULL_CENTRE = 36;

interface CatwalkRun {
  readonly run: Run;
  readonly reached: boolean;
  readonly seconds: number;
  readonly touches: Extract<GameEvent, { type: 'flattener/touched' }>[];
  readonly closest: number;
}

/** The slideshow side leg from the uplink checkpoint on the ground (no hops), with `hold` added to every frame. */
function catwalkRun(hold: Partial<InputFrame>): CatwalkRun {
  const run = start('cp-uplink');
  const spline = level.splines.find((s) => s.id === 'wt-slideshow');
  if (!spline) throw new Error('no wt-slideshow spline');
  const route: LevelRoute = { id: spline.id, kind: 'speedrun', splineId: spline.id, parSeconds: 1, hints: [] };
  const reachedGate = (): boolean => ofType(run.events, 'trigger/entered').some((e) => e.triggerId === 'md-photo-slideshow-catwalk');
  let closest = Infinity;
  const seconds = drive(
    run,
    new Autopilot(route, spline),
    () => reachedGate() || ofType(run.events, 'player/respawned').length > 0,
    30,
    (f) => {
      const chaser = run.sim.snapshot().flatteners.find((x) => x.id === 'md-flattener-catwalk');
      const o = run.sim.player.origin;
      if (chaser) closest = Math.min(closest, Math.hypot(chaser.position[0] - o.x, chaser.position[1] - o.y - HULL_CENTRE, chaser.position[2] - o.z));
      return { ...f, jump: false, ...hold };
    },
  );
  return { run, reached: reachedGate(), seconds, touches: ofType(run.events, 'flattener/touched'), closest };
}

/** Ways at the two surf ledges without the surf ramps. Each ends in a void, so a fair attempt respawns. */
const NO_SURF_RUNS: { name: string; checkpointId: string; points: LevelSpline['points'] }[] = [
  {
    // Off the avenue end past the Big Screen's south edge, toward the lid: the gorge screen wall turns it away.
    name: 'avenue to the tank lid',
    checkpointId: 'cp-avenue-end',
    points: [[3328, 8, 0], [3500, 8, 250], [3800, -200, 500], [3800, -384, 1200]],
  },
  {
    // From the clock ladder across the Low Feed into the lid's east face: 128 up, past any jump, so under it into the gorge.
    name: 'clock ladder to the tank lid',
    checkpointId: 'cp-clock',
    points: [[4608, -504, -1280], [4800, -504, 0], [4800, -504, 1200], [4300, -384, 1200], [3500, -384, 1200]],
  },
  {
    // Off the billboard roof beside the ramp, straight at the frame: 900 across, far past a fall from 392 above it.
    name: 'billboard ladder to the dusk ledge',
    checkpointId: 'cp-billboard-top',
    points: [[3328, 776, -1792], [3500, 776, -1600], [4000, 600, -1600], [4800, 392, -1792]],
  },
];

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

  it('the slideshow catwalks turn away a walker: the catwalk Flattener catches them and sends them back', () => {
    const r = catwalkRun({ walk: true });
    expect(r.touches.map((e) => e.flattenerId)).toEqual(['md-flattener-catwalk', 'md-flattener-catwalk']);
    expect(ofType(r.run.events, 'player/respawned')[0]?.checkpointId).toBe('cp-uplink');
    expect(r.reached).toBe(false);
  });

  it('the slideshow catwalks turn away a crouch-walker too', () => {
    const r = catwalkRun({ duck: true });
    expect(r.touches.length).toBeGreaterThan(0);
    expect(r.reached).toBe(false);
  });

  it('the slideshow catwalks let a runner through: run speed outpaces the catwalk Flattener', () => {
    const r = catwalkRun({});
    console.log(`[media-district] catwalk runner ${r.seconds.toFixed(2)}s, closest catwalk Flattener ${r.closest.toFixed(0)}u`);
    expect(r.reached).toBe(true);
    expect(r.touches).toHaveLength(0);
    expect(ofType(r.run.events, 'flattener/hunting').map((e) => e.flattenerId)).toContain('md-flattener-catwalk');
    expect(r.closest).toBeGreaterThan(CATWALK_CLEARANCE);
  });

  it.each(NO_SURF_RUNS)('no surf, no surf gate: $name', ({ checkpointId, points }) => {
    const run = start(checkpointId);
    const spline: LevelSpline = { id: 'test-no-surf', closed: false, points };
    const route: LevelRoute = { id: spline.id, kind: 'speedrun', splineId: spline.id, parSeconds: 1, hints: [] };
    drive(run, new Autopilot(route, spline), () => ofType(run.events, 'player/respawned').length > 0, 30);
    // The attempt was real: the player left the safe ground and fell into a void kill volume.
    expect(ofType(run.events, 'player/respawned')).toHaveLength(1);
    expect(ofType(run.events, 'player/surf-start')).toHaveLength(0);
    const entered = ofType(run.events, 'trigger/entered').map((e) => e.triggerId);
    expect(entered).not.toContain('md-lens-flare-angelfish-ledge');
    expect(entered).not.toContain('md-media-dusk-ledge');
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

  it('standing still on the tank lid gets struck twice by the lid guard and sent back', () => {
    const run = start('cp-tank-street');
    const spline = level.splines.find((s) => s.id === 'wt-angelfish');
    if (!spline) throw new Error('no wt-angelfish spline');
    const route: LevelRoute = { id: spline.id, kind: 'speedrun', splineId: spline.id, parSeconds: 1, hints: [] };
    const end = spline.points[spline.points.length - 1] ?? [0, 0, 0];
    const onLid = (): boolean => Math.hypot(run.sim.player.origin.x - end[0], run.sim.player.origin.z - end[2]) < LID_STOP_XZ;
    drive(run, new Autopilot(route, spline), onLid, 20);
    expect(ofType(run.events, 'trigger/entered').map((e) => e.triggerId)).toContain('md-lens-flare-angelfish-ledge');
    expect(ofType(run.events, 'player/respawned')).toHaveLength(0);
    for (let i = 0; i < 12 * PHYSICS_TICK_HZ; i++) run.sim.step({ ...EMPTY_INPUT_FRAME, yaw: run.sim.player.yaw });
    expect(ofType(run.events, 'flattener/touched').map((e) => [e.flattenerId, e.strike])).toEqual([
      ['md-flattener-tank-lid', 1],
      ['md-flattener-tank-lid', 2],
    ]);
    expect(ofType(run.events, 'player/respawned')).toHaveLength(1);
  });
});
