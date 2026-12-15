import { describe, expect, it } from 'vitest';
import { resolveProp, resolveSound } from '../../../src/lib/assets';
import { SFX_IDS } from '../../../src/lib/audio';
import { FALLBACK_PROP_ID, PROP_LIBRARY } from '../../../src/lib/engine/meshing/props.config';
import { availableAreas, getLevel } from '../../../src/levels/registry';

describe('asset catalogue', () => {
  const areas = availableAreas();

  it('covers all six areas', () => {
    expect(areas).toHaveLength(6);
  });

  for (const area of areas) {
    it(`resolves every prop and sound id in ${area}`, () => {
      const level = getLevel(area);
      const missing: string[] = [];
      for (const entity of level.entities) {
        if (entity.type === 'prop') {
          const prop = resolveProp(entity.propId);
          if (!prop.known) missing.push(`prop ${entity.propId}`);
          expect(Object.hasOwn(PROP_LIBRARY, prop.id)).toBe(true);
        }
        if (entity.type === 'sound') {
          const sound = resolveSound(entity.soundId);
          if (!sound.known) missing.push(`sound ${entity.soundId}`);
          expect(SFX_IDS).toContain(sound.id);
        }
      }
      expect(missing).toEqual([]);
    });
  }

  it('maps library props to themselves and unknown ids to the fallback', () => {
    expect(resolveProp('palm-tree')).toEqual({ id: 'palm-tree', known: true });
    expect(resolveProp('no-such-prop')).toEqual({ id: FALLBACK_PROP_ID, known: false });
    expect(resolveSound('no-such-sound').known).toBe(false);
    expect(resolveProp('toString').known).toBe(false);
  });
});
