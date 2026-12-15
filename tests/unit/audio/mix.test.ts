import { describe, expect, it } from 'vitest';
import type { GlossFieldView } from '../../../src/lib/contracts';
import { flatCrossfade, flatnessFrom, sampleGlossField, stemGains } from '../../../src/lib/audio/mix/mix';
import { STEM_IDS } from '../../../src/lib/audio/score/score.types';

const SPEEDS = [0, 100, 250, 400, 600, 900, 1500];
const GLOSSES = [0, 0.1, 0.25, 0.5, 0.75, 1];

describe('stem gains', () => {
  it('never fall as speed rises', () => {
    for (const gloss of GLOSSES) {
      for (let i = 1; i < SPEEDS.length; i++) {
        const lo = stemGains({ speed: SPEEDS[i - 1] ?? 0, gloss });
        const hi = stemGains({ speed: SPEEDS[i] ?? 0, gloss });
        for (const stem of STEM_IDS) expect(hi[stem]).toBeGreaterThanOrEqual(lo[stem]);
      }
    }
  });

  it('never fall as gloss rises', () => {
    for (const speed of SPEEDS) {
      for (let i = 1; i < GLOSSES.length; i++) {
        const lo = stemGains({ speed, gloss: GLOSSES[i - 1] ?? 0 });
        const hi = stemGains({ speed, gloss: GLOSSES[i] ?? 0 });
        for (const stem of STEM_IDS) expect(hi[stem]).toBeGreaterThanOrEqual(lo[stem]);
      }
    }
  });

  it('bring the beat and lead in with speed and gloss', () => {
    const rest = stemGains({ speed: 0, gloss: 0 });
    const full = stemGains({ speed: 900, gloss: 1 });
    expect(rest.beat).toBe(0);
    expect(rest.lead).toBe(0);
    expect(rest.pad).toBeGreaterThan(0);
    for (const stem of STEM_IDS) expect(full[stem]).toBeGreaterThan(rest[stem] - 1e-9);
    expect(full.beat).toBeGreaterThan(0.3);
    expect(full.lead).toBeGreaterThan(0.2);
  });

  it('stay within 0..1 on junk input', () => {
    const g = stemGains({ speed: Number.NaN, gloss: 7 });
    for (const stem of STEM_IDS) {
      expect(g[stem]).toBeGreaterThanOrEqual(0);
      expect(g[stem]).toBeLessThanOrEqual(1);
    }
  });
});

describe('flatness', () => {
  it('cross-fades with equal power', () => {
    expect(flatCrossfade(0)).toEqual({ rich: 1, flat: 0 });
    const end = flatCrossfade(1);
    expect(end.rich).toBeCloseTo(0);
    expect(end.flat).toBeCloseTo(1);
    const mid = flatCrossfade(0.5);
    expect(mid.rich ** 2 + mid.flat ** 2).toBeCloseTo(1);
  });

  it('falls as restoration and local gloss rise', () => {
    expect(flatnessFrom(0, 0)).toBe(1);
    expect(flatnessFrom(100, 1)).toBe(0);
    expect(flatnessFrom(50, 0.5)).toBeLessThan(flatnessFrom(20, 0.5));
  });

  it('samples the gloss field at a position', () => {
    const field: GlossFieldView = {
      resolution: 2,
      boundsMin: [0, 0],
      boundsMax: [100, 100],
      cells: new Float32Array([0, 1, 0.25, 0.5]),
      dirty: null,
      clearDirty: () => undefined,
    };
    expect(sampleGlossField(field, 10, 10)).toBe(0);
    expect(sampleGlossField(field, 90, 10)).toBe(1);
    expect(sampleGlossField(field, 10, 90)).toBe(0.25);
    expect(sampleGlossField(field, 500, 500)).toBe(1);
  });
});
