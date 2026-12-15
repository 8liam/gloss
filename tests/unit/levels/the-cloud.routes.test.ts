import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT_FRAME, EventBus, LevelSchema, type GameEvent, type Level } from '../../../src/lib/contracts';
import { createAutopilot, GameSim, runAutopilot, type AutopilotResult } from '../../../src/lib/sim';
import { level } from '../../../src/levels/the-cloud/the-cloud.level';
import { TC_PACKETS, TC_PARS, TC_ROUTES } from '../../../src/levels/the-cloud/the-cloud.config';
import { PACKETS_START } from '../../../src/levels/the-cloud/the-cloud.lines';
import { PACKET_EDGE_X, PACKET_EDGE_Y } from '../../../src/levels/the-cloud/the-cloud.packets';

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

const TICK_HZ = 64;
/** A mid-speed player: hops and strafes like the autopilot, but never above this horizontal speed. */
const MID_SPEED = 400;
/** The lip hop starts this far back from the packet edge. */
const LIP_INSET = 20;
/** Long enough for the whole fall from the last packet into the kill trigger. */
const HOP_SECONDS = 4;
/** A 400 u/s lip hop must miss the island by at least this much. */
const LIP_HOP_MARGIN = 64;

/**
 * The autopilot on a route, with horizontal speed clamped to `cap` after every
 * tick: a player who keeps moving but never builds real speed.
 */
function runCapped(routeId: string, cap: number, seconds: number, checkpointId?: string, waitSeconds = 0): Run {
  const s = sim(parsed(), checkpointId);
  standStill(s.sim, waitSeconds);
  const pilot = createAutopilot(s.sim, routeId);
  const feet = (): [number, number, number] => [s.sim.player.origin.x, s.sim.player.origin.y, s.sim.player.origin.z];
  pilot.resync(feet());
  let finished: number | null = null;
  let maxSpeed = 0;
  const off = s.sim.bus.onAny((e) => {
    if (e.type === 'route/finished' && e.routeId === routeId) finished = e.seconds;
    if (e.type === 'player/respawned') pilot.resync(feet());
  });
  for (let t = 0; t < seconds * TICK_HZ && finished === null; t++) {
    s.sim.step(pilot.next({ snapshot: s.sim.snapshot(), surfNormal: s.sim.surfNormal(), ladderFacing: s.sim.ladderFacing(), ladderTop: s.sim.ladderTop() }));
    const v = s.sim.player.velocity;
    const h = Math.hypot(v.x, v.z);
    if (h > cap) {
      v.x *= cap / h;
      v.z *= cap / h;
    }
    maxSpeed = Math.max(maxSpeed, Math.hypot(v.x, v.z));
  }
  off();
  const result: AutopilotResult = { finished: finished !== null, seconds: finished ?? seconds, maxSpeed, log: [] };
  return { ...s, result };
}

/** Patrols run on a clock from level start, so the tests below start the run at several phases. */
const START_DELAYS = [0, 0.5, 1, 1.5, 2, 2.5, 3];

function standStill(game: GameSim, seconds: number): void {
  const yaw = game.player.yaw;
  for (let i = 0; i < seconds * TICK_HZ; i++) game.step({ ...EMPTY_INPUT_FRAME, yaw });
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

  it('repaints every flattened floor on the way (100% restored keeps the Fork ending open)', () => {
    expect(game.glossField.restoredPercent).toBe(100);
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

  it('cannot be finished at mid speed: a 400 u/s hop off the lip of the last packet falls short, strafing all the way down', () => {
    const s = sim(parsed(), 'cp-packets');
    const islandY = PACKET_EDGE_Y - TC_PACKETS.gateDrop;
    // Standing on the last packet's lip, already running west at 400 u/s.
    s.sim.step({ ...EMPTY_INPUT_FRAME, yaw: s.sim.player.yaw });
    Object.assign(s.sim.player.origin, { x: PACKET_EDGE_X + LIP_INSET, y: PACKET_EDGE_Y, z: PACKETS_START[2] });
    Object.assign(s.sim.player.velocity, { x: -MID_SPEED, y: 0, z: 0 });
    const pilot = createAutopilot(s.sim, TC_ROUTES.packets);
    pilot.resync([s.sim.player.origin.x, s.sim.player.origin.y, s.sim.player.origin.z]);
    let reach = 0;
    for (let t = 0; t < HOP_SECONDS * TICK_HZ && ofType(s.events, 'player/respawned').length === 0; t++) {
      s.sim.step(pilot.next({ snapshot: s.sim.snapshot(), surfNormal: s.sim.surfNormal(), ladderFacing: s.sim.ladderFacing(), ladderTop: s.sim.ladderTop() }));
      if (s.sim.player.origin.y >= islandY) reach = Math.max(reach, PACKET_EDGE_X - s.sim.player.origin.x);
    }
    expect(ofType(s.events, 'player/jumped').length).toBeGreaterThan(0);
    expect(ofType(s.events, 'player/respawned')[0]?.checkpointId).toBe('cp-packets');
    // Measured: about 690u by the time the feet drop below the island top, against an 800u gap.
    expect(reach).toBeLessThan(TC_PACKETS.gateGap - LIP_HOP_MARGIN);
  });

  it('a bhop off the last packet clears the gap from anywhere on that packet', () => {
    const lvl = parsed();
    const s = sim(lvl, 'cp-packets');
    let takeoffX: number | null = null;
    let landingX: number | null = null;
    s.sim.bus.onAny((e) => {
      const { x, y } = s.sim.player.origin;
      if (e.type === 'player/jumped' && landingX === null && x <= PACKET_EDGE_X + TC_PACKETS.length && y >= PACKET_EDGE_Y - 1) takeoffX = x;
      if (e.type === 'player/landed' && landingX === null && takeoffX !== null && x < PACKET_EDGE_X) landingX = x;
    });
    const result = runAutopilot(s.sim, TC_ROUTES.packets, { maxSeconds: MAX_SECONDS });
    expect(result.finished, result.log.join('\n')).toBe(true);
    if (takeoffX === null || landingX === null) throw new Error('no takeoff from the last packet, or no landing past it');
    const fromEdge = PACKET_EDGE_X - landingX;
    const jump = takeoffX - landingX;
    // Lands past the gate gap, and the jump is long enough to clear it from the packet's back edge too.
    expect(fromEdge).toBeGreaterThan(TC_PACKETS.gateGap);
    expect(jump).toBeGreaterThan(TC_PACKETS.gateGap + TC_PACKETS.length);
  });
});

describe('the-cloud: Flatteners punish stopping', () => {
  it('never touch the fast line, whatever the patrol phase when it starts', () => {
    for (const delay of START_DELAYS) {
      const s = sim(parsed());
      standStill(s.sim, delay);
      const result = runAutopilot(s.sim, TC_ROUTES.gauntlet, { maxSeconds: MAX_SECONDS });
      expect(result.finished, `start after ${delay}s`).toBe(true);
      expect(ofType(s.events, 'flattener/touched'), `start after ${delay}s`).toHaveLength(0);
    }
  });

  it('touch a half-speed run: a crosser sweeps where a 400 u/s surf exit lands, whatever the phase', () => {
    for (const delay of START_DELAYS) {
      const { result, events } = runCapped(TC_ROUTES.gauntlet, MID_SPEED, MAX_SECONDS, undefined, delay);
      const touchedBy = ofType(events, 'flattener/touched').map((e) => e.flattenerId);
      expect(touchedBy.some((id) => id.endsWith('-crosser')), `start after ${delay}s: touched by ${touchedBy.join(', ')}`).toBe(true);
      // Hunting slower than the run, a crosser strikes once and is shaken off: the run still gets through.
      expect(result.finished, `start after ${delay}s`).toBe(true);
    }
  });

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
