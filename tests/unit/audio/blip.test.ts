import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS } from '../../../src/lib/contracts';
import { BLIP_VOICES } from '../../../src/lib/audio/blip/blip.config';
import { blipSchedule, countSyllables } from '../../../src/lib/audio/blip/blip-schedule';

describe('blips', () => {
  it('count syllables roughly', () => {
    expect(countSyllables('gloss')).toBe(1);
    expect(countSyllables('butterfly')).toBe(3);
    expect(countSyllables('hmm')).toBe(1);
  });

  it('scale with text length', () => {
    const voice = BLIP_VOICES.wren;
    const short = blipSchedule('Hi there.', voice);
    const long = blipSchedule('Hi there. The whole bay used to shine like this, every single day.', voice);
    expect(long.blips.length).toBeGreaterThan(short.blips.length);
    expect(long.duration).toBeGreaterThan(short.duration);
  });

  it('run faster for faster talkers', () => {
    const text = 'Keep moving and the colour comes back.';
    expect(blipSchedule(text, BLIP_VOICES.dash).duration).toBeLessThan(blipSchedule(text, BLIP_VOICES.plain).duration);
  });

  it('are deterministic and time-ordered', () => {
    const a = blipSchedule('Clarity is coming, ready or not?', BLIP_VOICES.pip);
    expect(blipSchedule('Clarity is coming, ready or not?', BLIP_VOICES.pip)).toEqual(a);
    for (let i = 1; i < a.blips.length; i++) {
      expect(a.blips[i]?.time ?? 0).toBeGreaterThan(a.blips[i - 1]?.time ?? 0);
    }
  });

  it('are empty for empty text', () => {
    expect(blipSchedule('', BLIP_VOICES.ada).blips).toHaveLength(0);
  });

  it('exist for every character', () => {
    for (const id of CHARACTER_IDS) expect(BLIP_VOICES[id].syllablesPerSecond).toBeGreaterThan(0);
  });
});
