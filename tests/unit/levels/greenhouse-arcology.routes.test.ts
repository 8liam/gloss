import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT_FRAME, EventBus, LevelSchema, PHYSICS_TICK_HZ, type GameEvent, type Level, type LevelRoute, type Vec3Tuple } from '../../../src/lib/contracts';
import { Autopilot, createAutopilot, GameSim, runAutopilot, type AutopilotResult } from '../../../src/lib/sim';
import { GA_PARS } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.config';
import { level as levelInput } from '../../../src/levels/greenhouse-arcology/greenhouse-arcology.level';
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

function startSim(checkpointId?: string): Run {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  return { sim: new GameSim(level, bus, { checkpointId }), events };
}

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
    sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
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
    { id: 'ga-sticky-note-line', from: 'cp-deck' },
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
      const fast = runAutopilot(new GameSim(shifted, new EventBus()), 'ga-fast-line', { maxSeconds: RUN_LIMIT });
      const vine = runAutopilot(new GameSim(shifted, new EventBus(), { checkpointId: 'cp-terraces' }), 'ga-vine-climb', { maxSeconds: RUN_LIMIT });
      expect(fast.finished && fast.seconds < route('ga-fast-line').parSeconds, fast.log.join('\n')).toBe(true);
      expect(vine.finished && vine.seconds < route('ga-vine-climb').parSeconds, vine.log.join('\n')).toBe(true);
    });
  }
});

describe('greenhouse-arcology seed vault delivery', () => {
  it('carries the catalogue orb down the shaft under par', () => {
    const { sim, events } = startSim('cp-top-terrace');
    const pilot = createAutopilot(sim, 'ga-seed-vault');
    drive(sim, pilot, RUN_LIMIT, () => ofType(events, 'orb/delivered').length > 0);
    const [delivered] = ofType(events, 'orb/delivered');
    expect(ofType(events, 'orb/picked-up')).toEqual([{ type: 'orb/picked-up', deliveryId: 'ga-seed-vault' }]);
    expect(delivered?.deliveryId).toBe('ga-seed-vault');
    const seconds = delivered?.seconds ?? Infinity;
    report('ga-seed-vault', seconds, GA_PARS.seedVault);
    expect(seconds).toBeLessThan(route('ga-seed-vault').parSeconds);
    expect(ofType(events, 'player/respawned')).toHaveLength(0);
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
  ): { triggers: string[]; collected: ReadonlySet<string> } {
    const { sim, events } = startSim(from);
    const spline = { id: 'probe', points, closed: false };
    const pilot = new Autopilot({ id: 'probe', kind: 'time-trial', splineId: 'probe', parSeconds: 1, hints }, spline);
    pilot.resync(origin(sim));
    for (let tick = 0; tick < seconds * PHYSICS_TICK_HZ; tick++) {
      const snapshot = sim.snapshot();
      const [x, , z] = snapshot.player.position;
      if (aimOnly && z > aimOnly.fromZ) {
        sim.step({ ...EMPTY_INPUT_FRAME, forward: true, jump: true, yaw: yawFacing(aimOnly.at[0] - x, aimOnly.at[2] - z) });
      } else {
        sim.step(pilot.next({ snapshot, surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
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
});
