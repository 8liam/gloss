import { describe, expect, it } from 'vitest';
import { sourceToMetres, viewBasis } from '../../../src/lib/audio/spatial/spatial';

describe('spatial', () => {
  it('converts Source units to metres', () => {
    const [x, y, z] = sourceToMetres([39.37, 0, -78.74]);
    expect(x).toBeCloseTo(1);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(-2);
  });

  it('follows the movement library view convention', () => {
    const level = viewBasis(0, 0);
    expect(level.forward[0]).toBeCloseTo(0);
    expect(level.forward[2]).toBeCloseTo(-1);
    expect(level.up[1]).toBeCloseTo(1);
    const left = viewBasis(90, 0);
    expect(left.forward[0]).toBeCloseTo(-1);
    const upward = viewBasis(0, 90);
    expect(upward.forward[1]).toBeCloseTo(1);
  });

  it('keeps forward and up orthonormal', () => {
    for (const [yaw, pitch] of [[30, 20], [200, -45], [-90, 80]] as const) {
      const { forward: f, up: u } = viewBasis(yaw, pitch);
      expect(f[0] * u[0] + f[1] * u[1] + f[2] * u[2]).toBeCloseTo(0);
      expect(Math.hypot(...f)).toBeCloseTo(1);
      expect(Math.hypot(...u)).toBeCloseTo(1);
    }
  });
});
