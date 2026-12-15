import { describe, expect, it } from 'vitest';
import { AREA_IDS } from '../../../src/lib/contracts';
import { AREA_MUSIC } from '../../../src/lib/audio/score/areas.config';
import { flattenBar, generateArrangement } from '../../../src/lib/audio/sequencer/patterns';
import { createRng } from '../../../src/lib/audio/sequencer/rng';
import { FLAT_GRID_STEPS, STEPS_PER_BAR } from '../../../src/lib/audio/sequencer/sequencer.config';
import { collectDueSteps, stepSeconds } from '../../../src/lib/audio/sequencer/timing';
import { pitchClass } from '../../../src/lib/audio/theory/theory';

const lagoon = AREA_MUSIC['lagoon-key'];

describe('rng', () => {
  it('repeats per seed and differs across seeds', () => {
    const a = createRng(7);
    const b = createRng(7);
    const c = createRng(8);
    const seqA = Array.from({ length: 8 }, () => a.next());
    expect(Array.from({ length: 8 }, () => b.next())).toEqual(seqA);
    expect(Array.from({ length: 8 }, () => c.next())).not.toEqual(seqA);
    for (const x of seqA) expect(x).toBeGreaterThanOrEqual(0);
    for (const x of seqA) expect(x).toBeLessThan(1);
  });
});

describe('patterns', () => {
  it('are deterministic per seed', () => {
    expect(generateArrangement(lagoon, 123)).toEqual(generateArrangement(lagoon, 123));
  });

  it('change with the seed', () => {
    expect(generateArrangement(lagoon, 123)).not.toEqual(generateArrangement(lagoon, 124));
  });

  it('keep every event inside the bar and every velocity in 0..1', () => {
    for (const area of AREA_IDS) {
      for (const bar of generateArrangement(AREA_MUSIC[area]).bars) {
        const events = [...Object.values(bar.notes).flat(), ...bar.drums];
        for (const e of events) {
          expect(e.step).toBeGreaterThanOrEqual(0);
          expect(e.step).toBeLessThan(STEPS_PER_BAR);
          expect(e.velocity).toBeGreaterThan(0);
          expect(e.velocity).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('put the lead on chord tones on strong beats', () => {
    for (const bar of generateArrangement(lagoon).bars) {
      const chordClasses = bar.chord.slice(0, 3).map(pitchClass);
      for (const note of bar.notes.lead) {
        if (note.step % 4 === 0) expect(chordClasses).toContain(pitchClass(note.midi));
      }
    }
  });
});

describe('flat mode', () => {
  const arrangement = generateArrangement(lagoon);

  it('quantises every onset to the grid and plays on sine waves', () => {
    for (const flat of arrangement.flatBars) {
      expect(flat.waveform).toBe('sine');
      for (const note of Object.values(flat.notes).flat()) expect(note.step % FLAT_GRID_STEPS).toBe(0);
      for (const hit of flat.drums) {
        expect(hit.step % FLAT_GRID_STEPS).toBe(0);
        expect(hit.drum).toBe('kick');
      }
    }
  });

  it('reduces harmony to triad tones', () => {
    for (const flat of arrangement.flatBars) {
      expect(flat.chord).toHaveLength(3);
      const classes = flat.chord.map(pitchClass);
      for (const note of Object.values(flat.notes).flat()) expect(classes).toContain(pitchClass(note.midi));
    }
  });

  it('is the same music: bars line up one to one', () => {
    expect(arrangement.flatBars).toHaveLength(arrangement.bars.length);
    const first = arrangement.bars[0];
    if (!first) throw new Error('no bars');
    expect(flattenBar(first).chord).toEqual(first.chord.slice(0, 3));
  });
});

describe('timing', () => {
  it('computes 16th-note length from tempo', () => {
    expect(stepSeconds(120)).toBeCloseTo(0.125);
  });

  it('collects only steps inside the lookahead window', () => {
    const r = collectDueSteps(0, 1, 1, 0.3, 0.125);
    expect(r.due.map((d) => d.step)).toEqual([0, 1, 2]);
    expect(r.nextStep).toBe(3);
    expect(r.nextTime).toBeCloseTo(1.375);
  });
});
