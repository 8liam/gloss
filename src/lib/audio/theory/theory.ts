import { A4_HZ, A4_MIDI, MODES, PITCH_CLASS_NAMES, SEMITONES_PER_OCTAVE, type ModeId } from './theory.config';

export function midiToHz(midi: number): number {
  return A4_HZ * 2 ** ((midi - A4_MIDI) / SEMITONES_PER_OCTAVE);
}

export function pitchClass(midi: number): number {
  return ((Math.round(midi) % SEMITONES_PER_OCTAVE) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;
}

export function pitchClassName(midi: number): string {
  return PITCH_CLASS_NAMES[pitchClass(midi)] ?? '?';
}

/** Sorted pitch classes of a key. Two keys with the same set sound the same harmonically. */
export function pitchClassSet(rootMidi: number, mode: ModeId): readonly number[] {
  return MODES[mode].map((i) => pitchClass(rootMidi + i)).sort((a, b) => a - b);
}

/**
 * MIDI note of a scale degree. Degrees past the scale length wrap into
 * higher octaves, negative degrees into lower ones.
 */
export function degreeToMidi(rootMidi: number, mode: ModeId, degree: number): number {
  const steps = MODES[mode];
  const len = steps.length;
  const octave = Math.floor(degree / len);
  const index = ((degree % len) + len) % len;
  return rootMidi + octave * SEMITONES_PER_OCTAVE + (steps[index] ?? 0);
}

/** Chord stacked in diatonic thirds on a scale degree. */
export function chordOnDegree(rootMidi: number, mode: ModeId, degree: number, size: number): readonly number[] {
  return Array.from({ length: size }, (_, i) => degreeToMidi(rootMidi, mode, degree + i * 2));
}

/** Nearest note to `midi` whose pitch class is in `targets` (pitch classes or notes). */
export function snapToPitchClasses(midi: number, targets: readonly number[]): number {
  if (targets.length === 0) return midi;
  const classes = targets.map(pitchClass);
  let best = Math.round(midi);
  let bestDistance = Infinity;
  for (let offset = -6; offset <= 6; offset++) {
    const candidate = Math.round(midi) + offset;
    if (classes.includes(pitchClass(candidate)) && Math.abs(offset) < bestDistance) {
      best = candidate;
      bestDistance = Math.abs(offset);
    }
  }
  return best;
}
