import { describe, expect, it } from 'vitest';
import { createAutopilot, buildWorld, GlossField, GlossMeter } from '../../../src/lib/sim';
import type { LevelBrush } from '../../../src/lib/contracts';
import { createPaintableTest } from '../../../src/lib/sim/gloss/paintable-mask';
import { speedRate } from '../../../src/lib/sim/gloss/gloss-meter';
import { GLOSS_METER, GLOSS_PAINT } from '../../../src/lib/sim/gloss/gloss.config';
import { fixtureSim, frame, ofType, stepFor } from './helpers';

describe('gloss meter', () => {
  it('ranks stopping as the worst thing to do', () => {
    expect(speedRate(0)).toBe(-GLOSS_METER.stopDrainRate);
    expect(speedRate(0)).toBeLessThan(speedRate(100));
    expect(speedRate(100)).toBeLessThan(speedRate(250));
    expect(speedRate(250)).toBeLessThan(0);
    expect(speedRate(400)).toBeGreaterThan(0);
  });

  it('fills while bhopping and drains when stopped', () => {
    const { sim, events } = fixtureSim();
    const pilot = createAutopilot(sim, 'fixture-fast-line');
    for (let i = 0; i < 4 * 64; i++) sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: null, ladderFacing: null, ladderTop: null }));
    const filled = sim.glossMeter;
    expect(filled).toBeGreaterThan(0.6);
    expect(ofType(events, 'gloss/changed').length).toBeGreaterThan(3);

    stepFor(sim, 2.5, frame({ yaw: -90 }));
    expect(sim.glossMeter).toBeLessThan(filled - 0.5);
    stepFor(sim, 2, frame({ yaw: -90 }));
    expect(sim.glossMeter).toBe(0);
    expect(ofType(events, 'gloss/changed').at(-1)?.meter).toBe(0);
  });

  it('only announces moves of at least one event step', () => {
    const meter = new GlossMeter();
    meter.update({ speed: 400, surfing: false, hopChain: 0, cleanLanding: false }, 1 / 64);
    expect(meter.takeChange()).toBeNull();
    meter.update({ speed: 400, surfing: true, hopChain: 4, cleanLanding: true }, 1);
    expect(meter.takeChange()).toBeGreaterThan(GLOSS_METER.eventStep);
  });
});

describe('gloss field', () => {
  const spec = {
    resolution: 16,
    boundsMin: [0, 0] as [number, number],
    boundsMax: [160, 160] as [number, number],
    initial: 'mixed' as const,
    flatRegions: [{ min: [0, 0] as [number, number], max: [80, 160] as [number, number] }],
  };

  it('starts mixed fields flat only inside flatRegions', () => {
    const field = new GlossField(spec);
    expect(field.sample(5, 5)).toBe(0);
    expect(field.sample(155, 5)).toBe(1);
    expect(field.restoredPercent).toBe(0);
  });

  it('restores flat cells by painting and tracks a dirty rect', () => {
    const field = new GlossField(spec);
    field.paint(40, 80, 30, 1);
    expect(field.restoredPercent).toBeGreaterThan(0);
    expect(field.dirty).not.toBeNull();
    field.clearDirty();
    expect(field.dirty).toBeNull();
    for (let x = 0; x <= 80; x += 10) for (let z = 0; z <= 160; z += 10) field.paint(x, z, 40, 1);
    expect(field.restoredPercent).toBe(100);
  });

  it('paints the fixture flat strip while the meter is high', () => {
    const { sim, events } = fixtureSim();
    const pilot = createAutopilot(sim, 'fixture-fast-line');
    const percents: number[] = [];
    for (let i = 0; i < 6 * 64; i++) {
      sim.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: null, ladderFacing: null, ladderTop: null }));
      if (i % 32 === 0) percents.push(sim.snapshot().restoredPercent);
    }
    expect(percents[0]).toBe(0);
    expect(percents.at(-1)).toBeGreaterThan(GLOSS_PAINT.milestones[0]);
    expect(percents).toEqual([...percents].sort((a, b) => a - b));
    expect(ofType(events, 'area/restored')[0]).toEqual({ type: 'area/restored', area: 'lagoon-key', percent: 25 });
    expect(sim.snapshot().glossField.dirty).not.toBeNull();
  });

  it('counts only flat cells over standable ground', () => {
    const base = fixtureSim().sim.glossField.paintableCount;
    // Stretch the flat strip over the gap (x 1200..1360): nothing to stand on there.
    const { sim } = fixtureSim({}, (level) => {
      level.glossField.flatRegions = [{ min: [500, -160], max: [1360, 160] }];
    });
    const field = sim.glossField;
    const n = field.resolution;
    let flat = 0;
    for (let i = 0; i < n * n; i++) if (field.cells[i] === 0) flat++;
    expect(field.paintableCount).toBe(base);
    expect(field.paintableCount).toBeLessThan(flat);
  });

  it('builds the mask for a 256 field over 300 brushes quickly', () => {
    const common = { material: 'tile' as const, solid: true, tags: [] as string[] };
    const brushes: LevelBrush[] = [];
    for (let i = 0; i < 300; i++) {
      const x = (i % 20) * 400;
      const z = Math.floor(i / 20) * 400;
      brushes.push({ kind: 'aabb', min: [x, -32, z], max: [x + 300, (i % 7) * 64, z + 300], ...common });
    }
    const world = buildWorld({ brushes, ladders: [] });
    const started = performance.now();
    const field = new GlossField(
      { resolution: 256, boundsMin: [0, 0], boundsMax: [8000, 6000], initial: 'flat', flatRegions: [] },
      createPaintableTest(world, -1000),
    );
    const ms = performance.now() - started;
    expect(field.paintableCount).toBeGreaterThan(0);
    expect(field.paintableCount).toBeLessThan(256 * 256);
    expect(ms, `mask build took ${ms.toFixed(0)}ms`).toBeLessThan(1000);
  });
});

