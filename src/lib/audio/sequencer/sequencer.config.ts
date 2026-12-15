/** Sequencer and pattern-generator constants. Pure data. */

export const STEPS_PER_BEAT = 4;
export const BEATS_PER_BAR = 4;
export const STEPS_PER_BAR = STEPS_PER_BEAT * BEATS_PER_BAR;
export const SECONDS_PER_MINUTE = 60;

/** Times the progression repeats in one arrangement loop, each with new variations. */
export const ARRANGEMENT_PASSES = 2;

/**
 * Lookahead scheduler, after the classic "tale of two clocks" approach.
 * Browsers throttle timers in hidden tabs (often to 1 s), far past this
 * lookahead, so the audio system stops the score while the page is hidden
 * and restarts it on return. Keep the lookahead small: it is also how late
 * a tempo or area change can be.
 */
export const SCHEDULER_INTERVAL_MS = 25;
export const SCHEDULER_LOOKAHEAD_S = 0.12;

/** Octave offsets (semitones) from the area root per stem. */
export const STEM_OCTAVE = {
  pad: 0,
  bells: 24,
  bass: -12,
  lead: 12,
} as const;

export const PATTERN = {
  bells: {
    /** Chance an arpeggio step sounds. */
    density: 0.62,
    velocityMin: 0.45,
    velocityMax: 0.9,
    lengthSteps: 2,
  },
  bass: {
    /** Steps where the bass may add a note after the downbeat. */
    optionalSteps: [3, 6, 8, 10, 14],
    optionalChance: 0.55,
    /** Interval choices over the chord root, in chord-tone index. */
    toneChoices: [0, 0, 1, 2],
    lengthSteps: 2,
    downbeatLength: 3,
  },
  beat: {
    kickSteps: [0, 10],
    kickOptional: [7, 13],
    kickOptionalChance: 0.3,
    snareSteps: [4, 12],
    ghostSteps: [2, 7, 9, 15],
    ghostChance: 0.28,
    ghostVelocity: 0.25,
    hatAccentEvery: 2,
  },
  lead: {
    /** Lead plays every other bar so it breathes. */
    barParity: 1,
    restChance: 0.3,
    noteChoices: [2, 2, 4, 4, 6],
    maxLeap: 3,
    degreeRange: [0, 9],
    velocity: 0.7,
  },
  pad: {
    velocity: 0.6,
  },
} as const;

/** Flat mode: quarter-note grid, triads, sine waves. */
export const FLAT_GRID_STEPS = 4;
