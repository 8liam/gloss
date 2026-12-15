import type { Adsr } from '../synth/synth.config';

/** Per-sound parameters for the one-shots in sfx.ts. Gains 0..1, times in seconds, pitches in MIDI or Hz as named. */

export const SHORT_ENV = { attack: 0.002, decay: 0.05, sustain: 0, release: 0.04 } as const satisfies Adsr;

export const BUBBLE_POP = {
  baseHz: 380,
  rangeHz: 620,
  /** Pitch it starts below and glides up from (a ratio). */
  glideRatio: 2.4,
  glideTime: 0.06,
  hold: 0.01,
  gain: 0.3,
  env: { attack: 0.002, decay: 0.07, sustain: 0, release: 0.03 },
} as const;

export const GLASS_CHIME = {
  chordSteps: [0, 2, 4],
  gainBase: 0.1,
  gainRange: 0.12,
  decay: 1.4,
  index: 1.1,
  noise: { hold: 0.01, gain: 0.08, cutoff: 600 },
} as const;

export const JUMP = {
  hold: 0.04,
  gainBase: 0.12,
  gainRange: 0.1,
  env: { attack: 0.01, decay: 0.12, sustain: 0, release: 0.05 },
  filter: { freq: 700, q: 1.2, sweepTo: 2200 },
} as const;

export const CHECKPOINT = {
  bellMidis: [79, 83, 86, 91],
  stagger: 0.075,
  bell: { gain: 0.16, decay: 1.8, ratio: 3.5, index: 1.8 },
  pad: { midi: 67, hold: 0.5, gain: 0.08 },
} as const;

export const ORB_PICKUP = {
  zip: {
    hz: 1500,
    hold: 0.25,
    gain: 0.14,
    env: { attack: 0.02, decay: 0.2, sustain: 0.4, release: 0.3 },
    glide: { from: 0.3, time: 0.3 },
    vibrato: { depth: 30, rate: 9 },
  },
  bellDelay: 0.18,
  bellMidis: [88, 95, 100],
  stagger: 0.05,
  bell: { gain: 0.08, decay: 1.2, ratio: 4, index: 1.5 },
} as const;

export const ORB_DELIVERY = {
  bellMidis: [72, 76, 79, 83, 86],
  stagger: 0.045,
  bell: { gain: 0.12, decay: 2.6, ratio: 3.5, index: 2 },
  padMidis: [60, 64, 67, 71],
  pad: { hold: 0.9, gain: 0.04, cutoff: 1600 },
} as const;

export const COLLECTIBLE = {
  midis: [84, 86, 88, 91, 96],
  stagger: 0.06,
  hold: 0.04,
  gain: 0.06,
  cutoff: 3400,
  bellDelay: 0.3,
  bellMidis: [96, 103],
  bellStagger: 0.04,
  bell: { gain: 0.1, decay: 1.5, ratio: 3.5, index: 1.4 },
} as const;

export const STRIKE = {
  /** Start pitch (MIDI) per strike level. */
  startMidi: { 1: 70, 2: 64 },
  /** Semitones the collapsing sine lands below the start, per level. */
  sineDrop: { 1: 5, 2: 6 },
  sineHold: { 1: 0.35, 2: 0.8 },
  detunes: [-18, 18],
  square: {
    hold: 0.25,
    gain: 0.07,
    env: { attack: 0.005, decay: 0.2, sustain: 0.5, release: 0.25 },
    glideFrom: 1.06,
    glideTime: 0.3,
    cutoff: 400,
    envAmount: 6,
  },
  sine: { delay: 0.2, gain: 0.2 },
  noise: { hold: 0.4, gain: 0.08, cutoff: 2000, sweepTo: 120 },
} as const;

export const FLATTENER_ALERT = {
  midis: [62, 57],
  stagger: 0.16,
  hold: 0.1,
  gain: 0.18,
} as const;

export const MAGLEV_PASS = {
  /** Gain at intensity 0 and the span intensity adds. */
  gainFloor: 0.3,
  gainSpan: 0.7,
  /** Share of the peak the low sawtooth hum gets. */
  humShare: 0.5,
  humCutoff: 380,
  swellDecay: 0.01,
  noiseQ: 0.7,
} as const;

export const RESTORE_BLOOM = {
  bellMidis: [74, 78, 81, 85, 88, 93],
  stagger: 0.06,
  bell: { gain: 0.09, decay: 2.2, ratio: 3.5, index: 2 },
  noise: { hold: 0.4, gain: 0.06, freq: 800, q: 1, sweepTo: 6000 },
} as const;

export const ROUTE_FINISH = {
  firstMidis: [72, 79, 84],
  stagger: 0.12,
  first: { gain: 0.14, decay: 1.8, ratio: 3.5, index: 2 },
  secondDelay: 0.36,
  secondMidis: [76, 79, 84, 88],
  second: { gain: 0.1, decay: 2.4, ratio: 2, index: 1.5 },
} as const;

export const QUEST_COMPLETE = {
  midis: [67, 72, 76, 79, 84],
  stagger: 0.09,
  bell: { gain: 0.12, decay: 2, ratio: 3.5, index: 1.6 },
} as const;

export const UI_CLICK = {
  tock: { hz: 1180, hold: 0.005, gain: 0.32, glide: { from: 1.45, time: 0.018 } },
  ping: { hz: 2950, hold: 0.002, gain: 0.07, decay: 0.02 },
  tick: {
    hold: 0.002,
    gain: 0.12,
    env: { attack: 0.001, decay: 0.012, sustain: 0, release: 0.01 },
    freq: 4200,
    q: 3,
  },
} as const;

export const UI_HOVER = { hz: 2340, hold: 0.004, gain: 0.07 } as const;

export const UI_CONFIRM = {
  bellMidis: [84, 91],
  stagger: 0.06,
  bell: { gain: 0.12, decay: 0.9, ratio: 3.5, index: 1.2 },
} as const;

export const UI_BACK = { midis: [86, 79], stagger: 0.06, hold: 0.03, gain: 0.12 } as const;
