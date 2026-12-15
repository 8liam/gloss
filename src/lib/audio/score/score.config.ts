/** Score instrument voicing and engine timing. */

export const INSTRUMENT = {
  pad: { gain: 0.11, detuneCents: 8, cutoffMinScale: 0.45, q: 0.8 },
  bells: { gain: 0.16, decay: 1.6 },
  bass: { gain: 0.34, cutoff: 520, envAmount: 2.5, subGain: 0.5, q: 2 },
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
    flute: { noiseHoldScale: 0.5, noiseGain: 0.15, noiseFreqScale: 2, noiseQ: 3 },
    glassSineGain: 0.6,
    supersaw: { gainScale: 0.45, q: 1, envAmount: 1 },
    kalimba: { ratio: 1, index: 0.8, overtoneScale: 2, overtoneGain: 0.3, overtoneHold: 0.02 },
    square: { gainScale: 0.6, q: 1.5, envAmount: 1.5 },
    choirGain: 0.9,
  },
  kick: { gain: 0.55, startHz: 150, endHz: 46, glide: 0.11, hold: 0.05 },
  snare: {
    gain: 0.2,
    bodyHz: 190,
    bodyGain: 0.12,
    noiseHz: 1900,
    softCutoff: 5500,
    noiseQ: 0.9,
    noiseHold: 0.02,
    noiseEnv: { attack: 0.002, decay: 0.09, sustain: 0, release: 0.06 },
    bodyHold: 0.01,
    bodyEnv: { attack: 0.002, decay: 0.06, sustain: 0, release: 0.04 },
  },
  hat: { gain: 0.07, highpass: 7800, q: 0.7, hold: 0.005, env: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.03 } },
  flat: { gain: 0.13, kickHz: 72, kickGain: 0.32, kickHold: 0.04, padGain: 0.07, bassGain: 0.22 },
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
  /** Time constant for fading the whole score in and out (stop, start, area change). */
  fadeTimeConstant: 0.15,
  /** Lead in before the first step after start or area change. */
  startDelay: 0.08,
} as const;
