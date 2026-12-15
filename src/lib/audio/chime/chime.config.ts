/**
 * GLOSS startup chime, about 4 s. Original voicing: an Eb major-ninth
 * string swell, a rising harp run, then a lift to Ab-over-Eb with a bell
 * strike and a high sparkle. Times in seconds from the start.
 */
export const CHIME = {
  duration: 4.4,
  strings: [
    { notes: [51, 58, 62, 67, 70], start: 0, hold: 1.75, attack: 1.1, release: 1.1 },
    { notes: [44, 56, 60, 63, 67, 72], start: 1.6, hold: 1.5, attack: 0.45, release: 1.2 },
  ],
  string: {
    detuneCents: [-9, -3, 4, 10],
    gain: 0.035,
    cutoffStart: 380,
    cutoffEnd: 3200,
    cutoffSweep: 1.8,
    vibratoCents: 7,
    vibratoHz: 5.1,
  },
  harp: {
    notes: [63, 67, 70, 74, 77, 79, 82, 86, 89],
    start: 0.22,
    step: 0.14,
    gain: 0.13,
    decay: 1.1,
    cutoff: 4200,
  },
  bells: {
    notes: [87, 82, 91],
    start: 1.72,
    stagger: 0.045,
    gain: 0.12,
    decay: 2.5,
    ratio: 3.5,
    index: 1.8,
  },
  sparkle: {
    notes: [96, 99, 103],
    start: 2.35,
    stagger: 0.09,
    gain: 0.05,
    decay: 1.6,
    ratio: 5.01,
    index: 1.1,
  },
  boom: { hz: 51.9, from: 1.8, start: 1.68, gain: 0.32, hold: 0.25 },
  /** Shared string lowpass resonance. */
  stringQ: 0.6,
  /** Envelope shape shared by both string layers (attack and release are per layer). */
  stringEnv: { decay: 0.3, sustain: 0.85 },
  /** Octave-up overtone layered on each harp note. */
  harpOvertone: { semitones: 12, gainScale: 0.25, hold: 0.005, decayScale: 0.5 },
  harpHold: 0.01,
  boomEnv: { attack: 0.01, decay: 0.6, sustain: 0.2, release: 0.8 },
  boomGlide: 0.15,
  /** Seconds after the chime ends before its graph is disconnected. */
  cleanupDelay: 1,
  /** Wet level into the reverb. */
  reverbSend: 0.6,
  /** Dry level straight to the destination. */
  dry: 0.85,
} as const;
