import { describe, expect, it } from 'vitest';
import { GlossFieldTexture } from './gloss-field-texture';

const spec = {
  resolution: 16,
  boundsMin: [0, 0] as [number, number],
  boundsMax: [160, 160] as [number, number],
  initial: 'mixed' as const,
  flatRegions: [{ min: [0, 0] as [number, number], max: [40, 80] as [number, number] }],
};

describe('GlossFieldTexture', () => {
  it('starts mixed fields glossy with flat regions zeroed', () => {
    const g = new GlossFieldTexture();
    g.load(spec);
    const bytes = g.debugBytes();
    // Region covers cells x 0..3, z 0..7.
    expect(bytes[0]).toBe(0);
    expect(bytes[7 * 16 + 3]).toBe(0);
    expect(bytes[7 * 16 + 4]).toBe(255);
    expect(bytes[8 * 16]).toBe(255);
  });

  it('uploads only the dirty rect and clears it', () => {
    const g = new GlossFieldTexture();
    g.load(spec);
    const cells = new Float32Array(256).fill(0.5);
    let cleared = false;
    g.upload({
      resolution: 16,
      boundsMin: [0, 0],
      boundsMax: [160, 160],
      cells,
      dirty: { x0: 0, z0: 0, x1: 1, z1: 0 },
      clearDirty: () => {
        cleared = true;
      },
    });
    const bytes = g.debugBytes();
    expect(bytes[0]).toBe(128);
    expect(bytes[1]).toBe(128);
    expect(bytes[2]).toBe(0);
    expect(cleared).toBe(true);
  });
});
