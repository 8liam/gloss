import { describe, expect, it } from 'vitest';
import { AREA_IDS } from '../../../src/lib/contracts';
import { AREA_MUSIC } from '../../../src/lib/audio/score/areas.config';
import { chordOnDegree, degreeToMidi, midiToHz, pitchClassSet, snapToPitchClasses } from '../../../src/lib/audio/theory/theory';

describe('theory', () => {
  it('maps A4 to 440 Hz and octaves to doubling', () => {
    expect(midiToHz(69)).toBeCloseTo(440);
    expect(midiToHz(81)).toBeCloseTo(880);
  });

  it('wraps scale degrees into octaves', () => {
    expect(degreeToMidi(60, 'major', 0)).toBe(60);
    expect(degreeToMidi(60, 'major', 7)).toBe(72);
    expect(degreeToMidi(60, 'major', -1)).toBe(59);
  });

  it('stacks diatonic thirds', () => {
    expect(chordOnDegree(60, 'major', 0, 4)).toEqual([60, 64, 67, 71]);
    expect(chordOnDegree(60, 'major', 5, 3)).toEqual([69, 72, 76]);
  });

  it('snaps to the nearest allowed pitch class', () => {
    expect(snapToPitchClasses(61, [60, 64, 67])).toBe(60);
    expect(snapToPitchClasses(66, [60, 64, 67])).toBe(67);
  });

  it('gives every area its own scale (pitch-class set)', () => {
    const sets = AREA_IDS.map((area) => {
      const m = AREA_MUSIC[area];
      return pitchClassSet(m.rootMidi, m.mode).join(',');
    });
    expect(new Set(sets).size).toBe(AREA_IDS.length);
  });

  it('gives every area a tempo and a lead instrument', () => {
    for (const area of AREA_IDS) {
      expect(AREA_MUSIC[area].bpm).toBeGreaterThan(60);
      expect(AREA_MUSIC[area].lead).toBeTruthy();
    }
  });
});
