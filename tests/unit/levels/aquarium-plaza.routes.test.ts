import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT_FRAME, EventBus, LevelSchema, PHYSICS_TICK_HZ, type Level } from '../../../src/lib/contracts';
import { createAutopilot, GameSim, runAutopilot } from '../../../src/lib/sim';
import { level } from '../../../src/levels/aquarium-plaza/aquarium-plaza.level';

/** A clean run must beat par by this factor, so a small physics change can't tip it over. */
const MARGIN = 0.85;
const MAX_SECONDS = 90;
/** A checkpoint closer than this (XZ, or height) to a finish point could finish an open run on respawn (finish gate: radius 128, half-height 128). */
const CHECKPOINT_FINISH_CLEARANCE = 256;
/** The fast line's long plaza run is along z 250; these x marks sit on it. */
const PLAZA_RUN_X = 4000;
const PLAZA_STOP_X = 5300;
/** Long enough for a hunting Flattener to close from its aggro edge. */
const STAND_SECONDS = 12;

const parsed: Level = LevelSchema.parse(level);

function par(routeId: string): number {
  const route = parsed.routes.find((r) => r.id === routeId);
  if (!route) throw new Error(`unknown route ${routeId}`);
  return route.parSeconds;
}

interface Run {
  readonly sim: GameSim;
  readonly events: string[];
  readonly respawns: () => number;
}

function start(checkpointId?: string): Run {
  const bus = new EventBus((e) => {
    throw e;
  });
  const sim = new GameSim(parsed, bus, checkpointId ? { checkpointId } : {});
  const events: string[] = [];
  let respawns = 0;
  bus.onAny((e) => {
    if (e.type === 'player/respawned') respawns++;
    if (e.type === 'trigger/entered') events.push(`trigger:${e.triggerId}`);
    if (e.type === 'player/surf-start') events.push('surf');
    if (e.type === 'flattener/hunting') events.push(`hunting:${e.flattenerId}`);
    if (e.type === 'flattener/touched') events.push(`touched:${e.flattenerId}`);
    if (e.type === 'route/finished') events.push(`finished:${e.routeId}`);
  });
  return { sim, events, respawns: () => respawns };
}

function report(routeId: string, seconds: number): void {
  const p = par(routeId);
  console.info(`${routeId}: ${seconds.toFixed(2)} s, par ${p} s (${((seconds / p) * 100).toFixed(0)}%)`);
}

describe('aquarium-plaza routes', () => {
  it('runs the fast line from spawn well under par', () => {
    const run = start();
    const result = runAutopilot(run.sim, 'ap-fast-line', { maxSeconds: MAX_SECONDS });
    report('ap-fast-line', result.seconds);
    expect(result.finished).toBe(true);
    expect(result.seconds).toBeLessThan(par('ap-fast-line') * MARGIN);
    expect(run.respawns()).toBe(0);
    expect(run.events).toContain('trigger:ap-arrival');
    expect(run.events).toContain('surf');
    // Flatteners hunt beside the line but never close on a runner at speed.
    expect(run.events).toContain('hunting:flattener-quarter-west');
    expect(run.events).toContain('hunting:flattener-plaza-north');
    expect(run.events.filter((e) => e.startsWith('touched:'))).toEqual([]);
  });

  it('keeps every checkpoint out of every timed route finish gate', () => {
    for (const r of parsed.routes.filter((x) => x.kind !== 'delivery')) {
      const points = parsed.splines.find((s) => s.id === r.splineId)?.points ?? [];
      const finish = points[points.length - 1];
      if (!finish) throw new Error(`route ${r.id} has no points`);
      for (const cp of parsed.entities.filter((e) => e.type === 'checkpoint')) {
        const away = Math.hypot(cp.position[0] - finish[0], cp.position[2] - finish[2]);
        const apart = away >= CHECKPOINT_FINISH_CLEARANCE || Math.abs(cp.position[1] - finish[1]) >= CHECKPOINT_FINISH_CLEARANCE;
        expect(apart, `${cp.id} vs ${r.id} finish: ${Math.round(away)}u`).toBe(true);
      }
    }
  });

  it('does not finish an open fast line when the player respawns at cp-fountain', () => {
    const run = start();
    const pilot = createAutopilot(run.sim, 'ap-fast-line');
    // Run the line up to its long plaza run, then drop to the kill plane after the fountain checkpoint.
    for (let i = 0; i < MAX_SECONDS * PHYSICS_TICK_HZ && run.sim.player.origin.x > PLAZA_RUN_X; i++) {
      const snapshot = run.sim.snapshot();
      run.sim.step(pilot.next({ snapshot, surfNormal: run.sim.surfNormal(), ladderFacing: run.sim.ladderFacing(), ladderTop: run.sim.ladderTop() }));
    }
    expect(run.events).not.toContain('finished:ap-fast-line');
    run.sim.respawn('cp-fountain');
    for (let i = 0; i < STAND_SECONDS * PHYSICS_TICK_HZ; i++) run.sim.step({ ...EMPTY_INPUT_FRAME, yaw: run.sim.player.yaw });
    expect(run.sim.checkpointId).toBe('cp-fountain');
    expect(run.respawns()).toBeGreaterThan(0);
    expect(run.events).not.toContain('finished:ap-fast-line');
  });

  it('punishes a stop on the long plaza run', () => {
    const run = start('cp-east-landing');
    const pilot = createAutopilot(run.sim, 'ap-fast-line');
    for (let i = 0; i < MAX_SECONDS * PHYSICS_TICK_HZ && run.sim.player.origin.x > PLAZA_STOP_X; i++) {
      const snapshot = run.sim.snapshot();
      run.sim.step(pilot.next({ snapshot, surfNormal: run.sim.surfNormal(), ladderFacing: run.sim.ladderFacing(), ladderTop: run.sim.ladderTop() }));
    }
    for (let i = 0; i < STAND_SECONDS * PHYSICS_TICK_HZ; i++) run.sim.step({ ...EMPTY_INPUT_FRAME, yaw: run.sim.player.yaw });
    expect(run.events).toContain('touched:flattener-plaza-north');
  });

  it('delivers the kiosk orb from the cafe well under par', () => {
    const run = start('cp-cafe');
    const pilot = createAutopilot(run.sim, 'ap-kiosk-refill');
    let delivered: number | null = null;
    run.sim.bus.on('orb/delivered', (e) => {
      if (e.deliveryId === 'ap-kiosk-refill') delivered = e.seconds;
    });
    for (let i = 0; i < MAX_SECONDS * PHYSICS_TICK_HZ && delivered === null; i++) {
      const snapshot = run.sim.snapshot();
      run.sim.step(
        pilot.next({ snapshot, surfNormal: run.sim.surfNormal(), ladderFacing: run.sim.ladderFacing(), ladderTop: run.sim.ladderTop() }),
      );
    }
    const seconds: number = delivered ?? Number.POSITIVE_INFINITY;
    report('ap-kiosk-refill', seconds);
    expect(seconds).toBeLessThan(par('ap-kiosk-refill') * MARGIN);
    expect(run.respawns()).toBe(0);
  });

  it('laps the tank ring from the roof well under par', () => {
    const run = start('cp-ring-roof');
    const result = runAutopilot(run.sim, 'ap-tank-ring', { maxSeconds: MAX_SECONDS });
    report('ap-tank-ring', result.seconds);
    expect(result.finished).toBe(true);
    expect(result.seconds).toBeLessThan(par('ap-tank-ring') * MARGIN);
    expect(run.respawns()).toBe(0);
    expect(run.events).toContain('surf');
  });

  const gates = [
    { routeId: 'ap-gate-clownfish', checkpointId: 'cp-lifeguard-tower', triggerId: 'ap-chrome-clownfish-ledge', surf: true },
    { routeId: 'ap-gate-weather', checkpointId: 'cp-weather-tower', triggerId: 'ap-weather-gadget-ledge', surf: true },
    { routeId: 'ap-gate-bubble', checkpointId: 'cp-board-stairs', triggerId: 'ap-bubble-dawn-ledge', surf: false },
    { routeId: 'ap-gate-tetra', checkpointId: 'cp-mika-bench', triggerId: 'ap-bevel-tetra-duct', surf: false },
  ] as const;

  for (const gate of gates) {
    it(`clears ${gate.routeId} and enters ${gate.triggerId} well under par`, () => {
      const run = start(gate.checkpointId);
      const result = runAutopilot(run.sim, gate.routeId, { maxSeconds: MAX_SECONDS });
      report(gate.routeId, result.seconds);
      expect(result.finished).toBe(true);
      expect(result.seconds).toBeLessThan(par(gate.routeId) * MARGIN);
      expect(run.respawns()).toBe(0);
      expect(run.events).toContain(`trigger:${gate.triggerId}`);
      if (gate.surf) expect(run.events).toContain('surf');
    });
  }

  it('needs a crouch-jump for the tetra duct', () => {
    const run = start('cp-mika-bench');
    const result = runAutopilot(run.sim, 'ap-gate-tetra', { maxSeconds: MAX_SECONDS });
    expect(result.log.some((line) => line.includes('hint crouch-jump'))).toBe(true);
  });
});
