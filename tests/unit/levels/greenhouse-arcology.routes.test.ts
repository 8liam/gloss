import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT_FRAME, EventBus, LevelSchema, PHYSICS_TICK_HZ, type GameEvent, type Level, type LevelRoute, type Vec3Tuple } from '../../../src/lib/contracts';
import { Autopilot, createAutopilot, GameSim, runAutopilot, type AutopilotResult } from '../../../src/lib/sim';
import { FLATTENER } from '../../../src/lib/sim/flatteners/flatteners.config';
import { GA_FLATTENER, GA_PARS, GA_STALL_SECONDS, GA_TERRACE } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.config';
import { LAYOUT, terraceFaces } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.geometry';
import { level as levelInput } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.level';
import { SEED_ORB_APPROACH } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.lines';
import { PATROLS } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.splines';
import { yawFacing } from '../../../src/utils/math/angles';

/**
 * Greenhouse Arcology lines through the real sim: the fast line, Dash's
 * vine climb, the sticky-note gate route and the seed-vault delivery all
 * finish under par, and two skill gates reject the wrong technique.
 */
const level: Level = LevelSchema.parse(levelInput);
/** Max simulated seconds per run. Well past every par, so a slow run fails on par, not on the limit. */
const RUN_LIMIT = 120;

interface Run {
  readonly sim: GameSim;
  readonly events: GameEvent[];
}

function startSim(checkpointId?: string, on: Level = level): Run {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  return { sim: new GameSim(on, bus, { checkpointId }), events };
}

/** A pilot on an ad-hoc spline, for lines that are not level routes. */
function probePilot(points: Vec3Tuple[], hints: LevelRoute['hints']): Autopilot {
  return new Autopilot({ id: 'probe', kind: 'time-trial', splineId: 'probe', parSeconds: 1, hints }, { id: 'probe', points, closed: false });
}

const pilotInput = (sim: GameSim): Parameters<Autopilot['next']>[0] => ({
  snapshot: sim.snapshot(),
  surfNormal: sim.surfNormal(),
  ladderFacing: sim.ladderFacing(),
  ladderTop: sim.ladderTop(),
});

const ofType = <T extends GameEvent['type']>(events: readonly GameEvent[], type: T): Extract<GameEvent, { type: T }>[] =>
  events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

function route(id: string): LevelRoute {
  const found = level.routes.find((r) => r.id === id);
  if (!found) throw new Error(`no route ${id}`);
  return found;
}

const origin = (sim: GameSim): Vec3Tuple => [sim.player.origin.x, sim.player.origin.y, sim.player.origin.z];

/** Drives a pilot until `done` or the limit. Returns ticks stepped. */
function drive(sim: GameSim, pilot: Autopilot, seconds: number, done: () => boolean): number {
  pilot.resync(origin(sim));
  let ticks = 0;
  while (ticks < seconds * PHYSICS_TICK_HZ && !done()) {
    sim.step(pilot.next(pilotInput(sim)));
    ticks++;
  }
  return ticks;
}

function report(id: string, seconds: number, par: number): void {
  console.info(`[greenhouse-arcology] ${id}: ${seconds.toFixed(2)}s / par ${par}s (${((seconds / par) * 100).toFixed(0)}% of par)`);
}

describe('greenhouse-arcology timed routes', () => {
  const cases = [
    { id: 'ga-fast-line', from: undefined },
    { id: 'ga-vine-climb', from: 'cp-terraces' },
    { id: 'ga-sticky-note-line', from: 'cp-lawn' },
  ] as const;

  for (const c of cases) {
    it(`${c.id} finishes under par with no respawn`, () => {
      const { sim, events } = startSim(c.from);
      const result: AutopilotResult = runAutopilot(sim, c.id, { maxSeconds: RUN_LIMIT });
      const par = route(c.id).parSeconds;
      report(c.id, result.seconds, par);
      expect(result.finished, result.log.join('\n')).toBe(true);
      expect(result.seconds).toBeLessThan(par);
      expect(ofType(events, 'player/respawned')).toHaveLength(0);
      expect(ofType(events, 'flattener/touched')).toHaveLength(0);
    });
  }

  it('fast line hops, crouch-jumps all seven planters, climbs both trellises and surfs the roof', () => {
    const { sim, events } = startSim();
    const result = runAutopilot(sim, 'ga-fast-line', { maxSeconds: RUN_LIMIT });
    expect(result.log.filter((l) => l.includes('hint crouch-jump'))).toHaveLength(7);
    expect(ofType(events, 'player/surf-start').length).toBeGreaterThan(0);
    expect(result.maxSpeed).toBeGreaterThan(900);
    expect(ofType(events, 'checkpoint/reached').map((e) => e.checkpointId)).toEqual([
      'cp-terraces',
      'cp-tier-1',
      'cp-deck',
      'cp-top-terrace',
      'cp-canopy',
      'cp-lawn',
    ]);
    const triggers = ofType(events, 'trigger/entered').map((e) => e.triggerId);
    for (const id of ['ga-atrium', 'ga-canopy', 'ga-canopy-radio']) expect(triggers).toContain(id);
  });
});

describe('greenhouse-arcology lines hold up off the ideal start', () => {
  /** Start offsets: [dx, dz, dyaw]. */
  const OFFSETS = [
    [-40, 0, 0],
    [40, 0, 0],
    [0, 40, 0],
    [0, -40, 0],
    [20, -30, 15],
    [-30, 30, -20],
  ] as const;

  for (const [dx, dz, dyaw] of OFFSETS) {
    it(`fast line and vine climb finish under par from a start shifted by (${dx}, ${dz}) and ${dyaw} degrees`, () => {
      const shifted: Level = LevelSchema.parse(levelInput);
      for (const e of shifted.entities) {
        if (e.type !== 'spawn' && e.id !== 'cp-terraces') continue;
        if (e.type !== 'spawn' && e.type !== 'checkpoint') continue;
        e.position = [e.position[0] + dx, e.position[1], e.position[2] + dz];
        e.yaw += dyaw;
      }
      const fastRun = startSim(undefined, shifted);
      const vineRun = startSim('cp-terraces', shifted);
      const fast = runAutopilot(fastRun.sim, 'ga-fast-line', { maxSeconds: RUN_LIMIT });
      const vine = runAutopilot(vineRun.sim, 'ga-vine-climb', { maxSeconds: RUN_LIMIT });
      expect(fast.finished && fast.seconds < route('ga-fast-line').parSeconds, fast.log.join('\n')).toBe(true);
      expect(vine.finished && vine.seconds < route('ga-vine-climb').parSeconds, vine.log.join('\n')).toBe(true);
      expect(ofType(fastRun.events, 'flattener/touched')).toHaveLength(0);
      expect(ofType(vineRun.events, 'flattener/touched')).toHaveLength(0);
    });
  }
});

describe('greenhouse-arcology seed vault delivery', () => {
  it('carries the catalogue orb from the far garden corner round the arcology and down the canopy shaft under par', () => {
    const { sim, events } = startSim('cp-top-terrace');
    drive(sim, probePilot(SEED_ORB_APPROACH.points, SEED_ORB_APPROACH.hints), RUN_LIMIT, () => ofType(events, 'orb/picked-up').length > 0);
    drive(sim, createAutopilot(sim, 'ga-seed-vault'), RUN_LIMIT, () => ofType(events, 'orb/delivered').length > 0);
    const [delivered] = ofType(events, 'orb/delivered');
    expect(ofType(events, 'orb/picked-up')).toEqual([{ type: 'orb/picked-up', deliveryId: 'ga-seed-vault' }]);
    expect(delivered?.deliveryId).toBe('ga-seed-vault');
    const seconds = delivered?.seconds ?? Infinity;
    report('ga-seed-vault', seconds, GA_PARS.seedVault);
    expect(seconds).toBeLessThan(route('ga-seed-vault').parSeconds);
    expect(ofType(events, 'player/respawned')).toHaveLength(0);
    expect(ofType(events, 'flattener/touched')).toHaveLength(0);
  });
});

describe('greenhouse-arcology skill gates reject the wrong skill', () => {
  /**
   * Plays an ad-hoc line from a checkpoint. With `aimOnly`, once Wren passes
   * `fromZ` the pilot hands over to forward-only input aimed at `at`: a
   * player who aims but never strafes. Returns triggers entered and items found.
   */
  function play(
    from: string | undefined,
    points: Vec3Tuple[],
    hints: LevelRoute['hints'],
    seconds: number,
    aimOnly?: { readonly fromZ: number; readonly at: Vec3Tuple },
    on: Level = level,
  ): { triggers: string[]; collected: ReadonlySet<string> } {
    const { sim, events } = startSim(from, on);
    const pilot = probePilot(points, hints);
    pilot.resync(origin(sim));
    for (let tick = 0; tick < seconds * PHYSICS_TICK_HZ; tick++) {
      const snapshot = sim.snapshot();
      const [x, , z] = snapshot.player.position;
      if (aimOnly && z > aimOnly.fromZ) {
        sim.step({ ...EMPTY_INPUT_FRAME, forward: true, jump: true, yaw: yawFacing(aimOnly.at[0] - x, aimOnly.at[2] - z) });
      } else {
        sim.step(pilot.next(pilotInput(sim)));
      }
    }
    return { triggers: ofType(events, 'trigger/entered').map((e) => e.triggerId), collected: sim.snapshot().collected };
  }

  const shelfApproach: Vec3Tuple[] = [
    [700, 8, 0],
    [1100, 8, -400],
    [1700, 8, -900],
    [1700, 8, -1400],
    [1700, 72, -1620],
    [1700, 8, -1840],
  ];

  it('pufferfish shelf: a crouch-jump gets in, a plain jump does not', () => {
    const release = { at: 1, action: 'release-jump' } as const;
    const crouch = play(undefined, shelfApproach, [release, { at: 3, action: 'crouch-jump' }], 12);
    expect(crouch.triggers).toContain('ga-dropshadow-pufferfish-shelf');
    expect(crouch.collected.has('fish-dropshadow-pufferfish')).toBe(true);
    expect(play(undefined, shelfApproach, [release, { at: 3, action: 'jump' }], 12).triggers).not.toContain('ga-dropshadow-pufferfish-shelf');
  });

  it('dew leaf: an air-strafed turn off the balcony lands it, aiming without strafing never does', () => {
    const balcony: Vec3Tuple[] = [
      [4100, 520, 1550],
      [3760, 520, 1650],
      [3760, 520, 2490],
    ];
    const leafTip: Vec3Tuple = [4200, 200, 2660];
    const strafed = play('cp-deck', [...balcony, [3820, 380, 2600], [4060, 200, 2650], leafTip], [{ at: 4, action: 'release-jump' }], 12);
    expect(strafed.triggers).toContain('ga-dew-leaf-ledge');
    expect(strafed.collected.has('wallpaper-dew-leaf')).toBe(true);
    // Hand over anywhere along the balcony corridor: forward-only input cannot bend the flight onto the leaf.
    for (const fromZ of [2210, 2300, 2400, 2480]) {
      const aimed = play('cp-deck', [...balcony, leafTip], [], 12, { fromZ, at: leafTip });
      expect(aimed.triggers, `aim-only from z=${fromZ}`).not.toContain('ga-dew-leaf-ledge');
    }
  });
  it('axolotl ledge: the irrigation ladder reaches the 448u tower top, nothing else does', () => {
    const { irrigationTower: tower } = LAYOUT;
    const foot: Vec3Tuple = [2300, 8, tower.max[1] + 20];
    const climb: Vec3Tuple[] = [[700, 8, 0], [2300, 8, -900], foot, [2300, tower.top + 8, foot[2]], [2300, tower.top + 8, -1200]];
    const hints: LevelRoute['hints'] = [{ at: 1, action: 'release-jump' }];
    const withLadder = play(undefined, climb, hints, 20);
    expect(withLadder.triggers).toContain('ga-reflection-axolotl-ledge');
    expect(withLadder.collected.has('fish-reflection-axolotl')).toBe(true);

    const noLadder: Level = LevelSchema.parse(levelInput);
    noLadder.ladders = noLadder.ladders.filter((l) => l.id !== 'irrigation');
    // Without the ladder: walk, hop and crouch-jump at the same face.
    for (const action of ['jump', 'crouch-jump'] as const) {
      const attempt = play(undefined, climb, [...hints, { at: 2, action }], 20, undefined, noLadder);
      expect(attempt.triggers, action).not.toContain('ga-reflection-axolotl-ledge');
      expect(attempt.collected.has('fish-reflection-axolotl'), action).toBe(false);
    }
  });
});

describe('greenhouse-arcology Flatteners punish stopping, not moving', () => {
  type Zone = keyof typeof GA_FLATTENER;
  const zones = Object.keys(GA_FLATTENER) as Zone[];
  const patrolLength = (zone: Zone): number =>
    PATROLS[zone].slice(1).reduce((sum, p, i) => {
      const q = PATROLS[zone][i] ?? p;
      return sum + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    }, 0);
  /** Seconds for one full ping-pong of a zone's patrol. */
  const cycle = (zone: Zone): number => (2 * patrolLength(zone)) / (FLATTENER.patrolSpeedFactor * GA_FLATTENER[zone].speed);
  /** Idle times before a run, every half second across `seconds`, so the patrols meet Wren in every phase. */
  const PHASE_STEP = 0.5;
  const phasesOver = (seconds: number): number[] => Array.from({ length: Math.ceil(seconds / PHASE_STEP) + 1 }, (_, i) => i * PHASE_STEP);

  /**
   * Idles at the spawn for `idle` seconds (far from every patrol), drives the fast line until `stopAt`
   * holds, then stands still. Returns seconds stood before the first touch after stopping, or Infinity.
   */
  function stall(idle: number, stopAt: (p: Vec3Tuple) => boolean): number {
    const { sim, events } = startSim();
    for (let tick = 0; tick < idle * PHYSICS_TICK_HZ; tick++) sim.step(EMPTY_INPUT_FRAME);
    drive(sim, createAutopilot(sim, 'ga-fast-line'), RUN_LIMIT, () => stopAt(origin(sim)));
    const before = ofType(events, 'flattener/touched').length;
    for (let tick = 0; tick < GA_STALL_SECONDS * PHYSICS_TICK_HZ; tick++) {
      sim.step(EMPTY_INPUT_FRAME);
      if (ofType(events, 'flattener/touched').length > before) return tick / PHYSICS_TICK_HZ;
    }
    return Infinity;
  }

  const { tier2, canopy, terracesA } = LAYOUT;
  const faces = terraceFaces(terracesA.faceX, terracesA.steps, 1);
  const sites: { name: string; zone: Zone; stopAt: (p: Vec3Tuple) => boolean }[] = [
    ...faces.map((face, i) => ({
      name: `A-terrace step face ${i + 1}`,
      zone: i < faces.length / 2 ? ('terraceWest' as const) : ('terraceEast' as const),
      stopAt: (p: Vec3Tuple) => p[0] >= face - GA_TERRACE.takeoffLead,
    })),
    { name: 'trellis-1 foot', zone: 'tier1', stopAt: (p) => p[2] >= tier2.zMin - 40 && p[1] < tier2.top },
    // Just off the trellis-2 top, before the first hop carries Wren south-west.
    { name: 'canopy landing', zone: 'canopy', stopAt: (p) => p[1] >= canopy.top && p[0] <= canopy.xMax - 60 },
  ];

  for (const site of sites) {
    it(`standing still at the ${site.name} gets Wren touched within ${GA_STALL_SECONDS}s in every patrol phase`, () => {
      const waits = phasesOver(cycle(site.zone)).map((idle) => ({ idle, seconds: stall(idle, site.stopAt) }));
      const worst = waits.reduce((a, b) => (b.seconds > a.seconds ? b : a));
      console.info(`[greenhouse-arcology] stall at ${site.name}: worst ${worst.seconds.toFixed(1)}s (idle ${worst.idle}s), ${waits.length} phases`);
      expect(worst.seconds).toBeLessThan(GA_STALL_SECONDS);
    });
  }

  const longestCycle = Math.max(...zones.map(cycle));
  const lines = [
    { id: 'ga-fast-line', from: undefined },
    { id: 'ga-sticky-note-line', from: 'cp-lawn' },
  ] as const;
  for (const line of lines) {
    it(`${line.id} gets no touch whatever phase the patrols are in`, () => {
      const touched: number[] = [];
      for (const idle of phasesOver(longestCycle)) {
        const { sim, events } = startSim(line.from);
        for (let tick = 0; tick < idle * PHYSICS_TICK_HZ; tick++) sim.step(EMPTY_INPUT_FRAME);
        const result = runAutopilot(sim, line.id, { maxSeconds: RUN_LIMIT });
        expect(result.finished, `idle ${idle}s`).toBe(true);
        if (ofType(events, 'flattener/touched').length > 0) touched.push(idle);
      }
      expect(touched, 'idle seconds before the run that ended in a touch').toEqual([]);
    });
  }
});
