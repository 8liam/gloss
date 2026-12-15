import { describe, expect, it } from 'vitest';
import { EventBus, LevelSchema, PHYSICS_TICK_HZ, type Level } from '../../../src/lib/contracts';
import { createAutopilot, GameSim, runAutopilot } from '../../../src/lib/sim';
import { level } from '../../../src/levels/aquarium-plaza/aquarium-plaza.level';

/** A clean run must beat par by this factor, so a small physics change can't tip it over. */
const MARGIN = 0.85;
const MAX_SECONDS = 90;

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
