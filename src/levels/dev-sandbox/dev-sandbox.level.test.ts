import { describe, expect, it } from 'vitest';
import { LevelSchema } from '../../lib/contracts';
import { DEV_SANDBOX_LEVEL } from './dev-sandbox.level';

describe('dev sandbox level', () => {
  it('parses with LevelSchema', () => {
    const result = LevelSchema.safeParse(DEV_SANDBOX_LEVEL);
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it('has water, a ladder, a surf ramp and a flat gloss region', () => {
    const level = LevelSchema.parse(DEV_SANDBOX_LEVEL);
    expect(level.entities.some((e) => e.type === 'water')).toBe(true);
    expect(level.ladders.length).toBeGreaterThan(0);
    expect(level.brushes.some((b) => b.kind === 'planes' && b.tags.includes('surf'))).toBe(true);
    expect(level.glossField.flatRegions.length).toBeGreaterThan(0);
  });
});
