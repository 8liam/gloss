/** Score instrument voicing and engine timing. */

export const INSTRUMENT = {
  pad: { gain: 0.11, detuneCents: 8, cutoffMinScale: 0.45 },
  bells: { gain: 0.16, decay: 1.6 },
  bass: { gain: 0.34, cutoff: 520, envAmount: 2.5, subGain: 0.5 },
  lead: {
    gain: 0.13,
    vibratoCents: 14,
    vibratoHz: 5.2,
    cutoff: 2800,
    supersawDetune: [-14, 0, 14],
    choirFormants: [
      { freq: 720, q: 6 },
      { freq: 1150, q: 8 },
      { freq: 2600, q: 10 },
    ],
    glassRatio: 3.01,
    glassIndex: 1.4,
    glassDecay: 1.2,
    kalimbaDecay: 0.9,
  },
  kick: { gain: 0.55, startHz: 150, endHz: 46, glide: 0.11 },
  snare: { gain: 0.2, bodyHz: 190, bodyGain: 0.12, noiseHz: 1900, softCutoff: 5500 },
  hat: { gain: 0.07, highpass: 7800 },
  flat: { gain: 0.13, kickHz: 72, kickGain: 0.32, padGain: 0.07, bassGain: 0.22 },
} as const;

/** Reverb send per stem. */
export const REVERB_SEND = { pad: 0.45, bells: 0.5, beat: 0.12, bass: 0.05, lead: 0.35, flat: 0.08 } as const;

export const SCORE_TIMING = {
  /** Area cross-fade out and in. */
  areaFadeSeconds: 0.6,
  /** Smoothing for stem and flatness gain moves. */
  mixTimeConstant: 0.35,
  /** Below this, a layer is silent and its notes are not scheduled at all. */
  audibleThreshold: 0.003,
  /** Lead in before the first step after start or area change. */
  startDelay: 0.08,
} as const;
