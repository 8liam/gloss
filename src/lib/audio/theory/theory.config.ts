/** Music theory constants. Pure data, safe in Node. */

export const SEMITONES_PER_OCTAVE = 12;
export const A4_MIDI = 69;
export const A4_HZ = 440;

/** Interval sets in semitones from the tonic. */
export const MODES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
} as const satisfies Record<string, readonly number[]>;

export type ModeId = keyof typeof MODES;

/** Pitch-class names for display only. */
export const PITCH_CLASS_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

/** Chord sizes: triad (flat mode) and seventh (full mode). */
export const TRIAD_SIZE = 3;
export const SEVENTH_SIZE = 4;
