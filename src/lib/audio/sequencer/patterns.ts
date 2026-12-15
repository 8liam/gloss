import { chordOnDegree, degreeToMidi, snapToPitchClasses } from '../theory/theory';
import { MODES, SEVENTH_SIZE, TRIAD_SIZE } from '../theory/theory.config';
import type {
  AreaMusic,
  Arrangement,
  Bar,
  DrumEvent,
  FlatBar,
  MelodicStemId,
  NoteEvent,
} from '../score/score.types';
import { createRng, type Rng } from './rng';
import {
  ARRANGEMENT_PASSES,
  FLAT_GRID_STEPS,
  PATTERN,
  STEM_OCTAVE,
  STEPS_PER_BAR,
  STEPS_PER_BEAT,
} from './sequencer.config';

const FLAT_VELOCITY = 0.5;

function padNotes(chord: readonly number[]): NoteEvent[] {
  return chord.map((midi) => ({
    step: 0,
    midi: midi + STEM_OCTAVE.pad,
    velocity: PATTERN.pad.velocity,
    lengthSteps: STEPS_PER_BAR,
  }));
}

function bellNotes(chord: readonly number[], rng: Rng): NoteEvent[] {
  const { density, velocityMin, velocityMax, lengthSteps } = PATTERN.bells;
  const tones = [...chord, ...chord.map((n) => n + 12)];
  const descending = rng.chance(0.5);
  const notes: NoteEvent[] = [];
  for (let step = 0; step < STEPS_PER_BAR; step++) {
    if (step !== 0 && !rng.chance(density)) continue;
    const index = step % tones.length;
    const tone = tones[descending ? tones.length - 1 - index : index] ?? chord[0] ?? 0;
    notes.push({
      step,
      midi: tone + STEM_OCTAVE.bells,
      velocity: rng.range(velocityMin, velocityMax),
      lengthSteps,
    });
  }
  return notes;
}

function bassNotes(chord: readonly number[], rng: Rng): NoteEvent[] {
  const { optionalSteps, optionalChance, toneChoices, lengthSteps, downbeatLength } = PATTERN.bass;
  const root = chord[0] ?? 0;
  const notes: NoteEvent[] = [
    { step: 0, midi: root + STEM_OCTAVE.bass, velocity: 0.9, lengthSteps: downbeatLength },
  ];
  for (const step of optionalSteps) {
    if (!rng.chance(optionalChance)) continue;
    const tone = chord[rng.pick(toneChoices)] ?? root;
    notes.push({ step, midi: tone + STEM_OCTAVE.bass, velocity: rng.range(0.55, 0.8), lengthSteps });
  }
  return notes;
}

function leadNotes(music: AreaMusic, chordDegree: number, barIndex: number, rng: Rng): NoteEvent[] {
  const { barParity, restChance, noteChoices, maxLeap, degreeRange, velocity } = PATTERN.lead;
  if (barIndex % 2 !== barParity) return [];
  const chordDegrees = [chordDegree, chordDegree + 2, chordDegree + 4];
  const scaleLength = MODES[music.mode].length;
  const [low, high] = degreeRange;
  let degree = chordDegree + 2;
  const notes: NoteEvent[] = [];
  let step = 0;
  while (step < STEPS_PER_BAR) {
    const length = Math.min(rng.pick(noteChoices), STEPS_PER_BAR - step);
    const rest = step !== 0 && rng.chance(restChance);
    degree = Math.max(low, Math.min(high, degree + Math.round(rng.range(-maxLeap, maxLeap))));
    if (step % STEPS_PER_BEAT === 0) {
      // Strong beats land on the nearest chord tone that stays in range.
      const candidates = chordDegrees
        .flatMap((d) => [d - scaleLength, d, d + scaleLength])
        .filter((d) => d >= low && d <= high);
      degree = candidates.reduce((best, d) => (Math.abs(d - degree) < Math.abs(best - degree) ? d : best), candidates[0] ?? degree);
    }
    if (!rest) {
      notes.push({
        step,
        midi: degreeToMidi(music.rootMidi + STEM_OCTAVE.lead, music.mode, degree),
        velocity: velocity * rng.range(0.85, 1),
        lengthSteps: length,
      });
    }
    step += length;
  }
  return notes;
}

function drumEvents(music: AreaMusic, rng: Rng): DrumEvent[] {
  const b = PATTERN.beat;
  const events: DrumEvent[] = [];
  for (const step of b.kickSteps) events.push({ step, drum: 'kick', velocity: 1 });
  for (const step of b.kickOptional) {
    if (rng.chance(b.kickOptionalChance)) events.push({ step, drum: 'kick', velocity: 0.7 });
  }
  for (const step of b.snareSteps) events.push({ step, drum: 'snare', velocity: 0.85 });
  for (const step of b.ghostSteps) {
    if (rng.chance(b.ghostChance)) events.push({ step, drum: 'snare', velocity: b.ghostVelocity });
  }
  for (let step = 0; step < STEPS_PER_BAR; step++) {
    const onEighth = step % b.hatAccentEvery === 0;
    if (onEighth || rng.chance(music.hatDensity)) {
      events.push({ step, drum: 'hat', velocity: onEighth ? 0.6 : rng.range(0.2, 0.4) });
    }
  }
  return events.sort((a, b2) => a.step - b2.step);
}

export function generateBar(music: AreaMusic, barIndex: number, rng: Rng): Bar {
  const degree = music.progression[barIndex % music.progression.length] ?? 0;
  const chord = chordOnDegree(music.rootMidi, music.mode, degree, SEVENTH_SIZE);
  return {
    chord,
    notes: {
      pad: padNotes(chord),
      bells: bellNotes(chord, rng),
      bass: bassNotes(chord, rng),
      lead: leadNotes(music, degree, barIndex, rng),
    },
    drums: drumEvents(music, rng),
  };
}

function quantiseNotes(notes: readonly NoteEvent[], triad: readonly number[], grid: number): NoteEvent[] {
  const byStep = new Map<number, NoteEvent>();
  for (const note of notes) {
    const step = Math.floor(note.step / grid) * grid;
    const key = step * 1000 + snapToPitchClasses(note.midi, triad);
    if (byStep.has(key)) continue;
    byStep.set(key, {
      step,
      midi: snapToPitchClasses(note.midi, triad),
      velocity: FLAT_VELOCITY,
      lengthSteps: Math.max(grid, Math.ceil(note.lengthSteps / grid) * grid),
    });
  }
  return [...byStep.values()].sort((a, b) => a.step - b.step || a.midi - b.midi);
}

/**
 * The Clarity version of a bar: every onset snapped to the grid, chords cut
 * to triads, melodies snapped to triad tones, drums reduced to a kick.
 */
export function flattenBar(bar: Bar, grid: number = FLAT_GRID_STEPS): FlatBar {
  const triad = bar.chord.slice(0, TRIAD_SIZE);
  const notes: Record<MelodicStemId, NoteEvent[]> = {
    pad: quantiseNotes(bar.notes.pad.slice(0, TRIAD_SIZE), triad, grid),
    bells: quantiseNotes(bar.notes.bells, triad, grid),
    bass: quantiseNotes(bar.notes.bass, triad, grid),
    lead: quantiseNotes(bar.notes.lead, triad, grid),
  };
  const kickSteps = new Set(
    bar.drums.filter((d) => d.drum === 'kick').map((d) => Math.floor(d.step / grid) * grid),
  );
  return {
    chord: triad,
    notes,
    drums: [...kickSteps].sort((a, b) => a - b).map((step) => ({ step, drum: 'kick', velocity: FLAT_VELOCITY })),
    waveform: 'sine',
    grid,
  };
}

/** Full loop for an area. Deterministic per seed. */
export function generateArrangement(music: AreaMusic, seed: number = music.seed): Arrangement {
  const rng = createRng(seed);
  const barCount = music.progression.length * ARRANGEMENT_PASSES;
  const bars = Array.from({ length: barCount }, (_, i) => generateBar(music, i, rng));
  return { bars, flatBars: bars.map((bar) => flattenBar(bar)) };
}
