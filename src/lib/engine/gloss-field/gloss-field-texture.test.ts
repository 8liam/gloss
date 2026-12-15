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

  it('copies every cell when the view resolution or bounds differ, even with a small or no dirty rect', () => {
    const g = new GlossFieldTexture();
    g.load(spec);
    const cells = new Float32Array(32 * 32).fill(0.25);
    g.upload({
      resolution: 32,
      boundsMin: [0, 0],
      boundsMax: [320, 320],
      cells,
      dirty: { x0: 0, z0: 0, x1: 0, z1: 0 },
      clearDirty: () => undefined,
    });
    const bytes = g.debugBytes();
    expect(bytes.length).toBe(32 * 32);
    expect(bytes[31 * 32 + 31]).toBe(64);

    // Same resolution, moved bounds, not dirty: still a full copy.
    const moved = new Float32Array(32 * 32).fill(1);
    g.upload({ resolution: 32, boundsMin: [100, 0], boundsMax: [420, 320], cells: moved, dirty: null, clearDirty: () => undefined });
    expect(g.debugBytes()[17 * 32 + 5]).toBe(255);
  });
});
