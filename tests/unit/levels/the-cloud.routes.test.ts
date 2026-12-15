import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT_FRAME, EventBus, LevelSchema, type GameEvent, type Level } from '../../../src/lib/contracts';
import { GameSim, runAutopilot, type AutopilotResult } from '../../../src/lib/sim';
import { level } from '../../../src/levels/the-cloud/the-cloud.level';
import { TC_PARS, TC_ROUTES } from '../../../src/levels/the-cloud/the-cloud.config';
import { PACKETS_START } from '../../../src/levels/the-cloud/the-cloud.lines';

/** Every timed route of the Cloud, driven by the autopilot through real physics. */

const MAX_SECONDS = 120;
/** "Robust" means comfortably under par, not by a hair. */
const PAR_MARGIN = 0.75;

interface Run {
  readonly sim: GameSim;
  readonly result: AutopilotResult;
  readonly events: GameEvent[];
}

function parsed(): Level {
  return LevelSchema.parse(level);
}

function sim(levelData: Level, checkpointId?: string): { sim: GameSim; events: GameEvent[] } {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  return { sim: new GameSim(levelData, bus, checkpointId ? { checkpointId } : {}), events };
}

function run(routeId: string, checkpointId?: string, levelData: Level = parsed()): Run {
  const s = sim(levelData, checkpointId);
  return { ...s, result: runAutopilot(s.sim, routeId, { maxSeconds: MAX_SECONDS }) };
}

function ofType<T extends GameEvent['type']>(events: readonly GameEvent[], type: T): Extract<GameEvent, { type: T }>[] {
  return events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);
}

describe('the-cloud: tc-gauntlet (fast line, spawn to the original servers)', () => {
  const { sim: game, result, events } = run(TC_ROUTES.gauntlet);

  it('finishes well under par', () => {
    expect(result.finished, result.log.join('\n')).toBe(true);
    expect(result.seconds).toBeLessThan(TC_PARS.gauntlet * PAR_MARGIN);
  });

  it('runs clean: no respawn and no Flattener touch at full speed', () => {
    expect(ofType(events, 'player/respawned')).toHaveLength(0);
    expect(ofType(events, 'flattener/touched')).toHaveLength(0);
  });

  it('climbs with two crouch-jumps and the ladder, then surfs all three ramps', () => {
    expect(result.log.filter((l) => l.includes('hint crouch-jump'))).toHaveLength(2);
    expect(ofType(events, 'trigger/entered').map((e) => e.triggerId)).toContain('tc-ascent');
    expect(ofType(events, 'player/surf-start').length).toBeGreaterThanOrEqual(3);
    expect(result.maxSpeed).toBeGreaterThan(700);
  });

  it('passes every main-line checkpoint in order', () => {
    expect(ofType(events, 'checkpoint/reached').map((e) => e.checkpointId)).toEqual([
      'cp-puffs',
      'cp-lobby',
      'cp-bridge-1',
      'cp-rack-aisle',
      'cp-bridge-3',
    ]);
  });

  it('repaints more than half of the flattened floors on the way (main quest restore objective)', () => {
    expect(game.glossField.restoredPercent).toBeGreaterThanOrEqual(60);
  });
});

describe('the-cloud: tc-cloud-interior-packets (bhop gate)', () => {
  it('finishes well under par from the packet stream checkpoint', () => {
    const { result, events } = run(TC_ROUTES.packets, 'cp-packets');
    expect(result.finished, result.log.join('\n')).toBe(true);
    expect(result.seconds).toBeLessThan(TC_PARS.packets * PAR_MARGIN);
    expect(ofType(events, 'player/respawned')).toHaveLength(0);
  });

  it('cannot be finished on foot: a running jump off the last packet falls short of the island', () => {
    const data = parsed();
    // Same line, run only: jump released from the start, one jump at the last packet's edge.
    data.splines.push({
      id: 'packets-on-foot',
      closed: false,
      points: [PACKETS_START, [2400, 904, -1100], [140, 648, -1100], [-1500, 136, -1100]],
    });
    data.routes.push({
      id: 'packets-on-foot',
      kind: 'time-trial',
      splineId: 'packets-on-foot',
      parSeconds: TC_PARS.packets,
      hints: [
        { at: 0, action: 'release-jump' },
        { at: 2, action: 'jump' },
      ],
    });
    const { result, events } = run('packets-on-foot', 'cp-packets', data);
    expect(result.finished).toBe(false);
    expect(ofType(events, 'player/respawned')[0]?.checkpointId).toBe('cp-packets');
    expect(result.maxSpeed).toBeLessThan(450);
  });
});

describe('the-cloud: Flatteners punish stopping', () => {
  it('catches a syncer who stands still on a bridge after a surf', () => {
    const { sim: game, events } = sim(parsed(), 'cp-bridge-1');
    const yaw = game.player.yaw;
    for (let i = 0; i < 64 * 10; i++) game.step({ ...EMPTY_INPUT_FRAME, yaw });
    expect(ofType(events, 'flattener/touched').length).toBeGreaterThan(0);
  });

  it('leaves you alone in the council room, where the dialogue and the final choice happen', () => {
    const { sim: game, events } = sim(parsed(), 'cp-server-hall');
    const yaw = game.player.yaw;
    for (let i = 0; i < 64 * 60; i++) game.step({ ...EMPTY_INPUT_FRAME, yaw });
    expect(ofType(events, 'flattener/hunting')).toHaveLength(0);
  });
});
