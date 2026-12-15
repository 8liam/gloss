import { midiToHz } from '../theory/theory';
import { ENVELOPES } from '../synth/synth.config';
import { playFmBell, playNoise, playTone } from '../synth/voices';
import { LANDING, MAGLEV, type SfxId, type UiSoundId } from './sfx.config';

/** A one-shot: context, destination, start time and a 0..1 intensity. */
export type OneShot = (ctx: BaseAudioContext, dest: AudioNode, time: number, intensity: number) => void;

const short = { attack: 0.002, decay: 0.05, sustain: 0, release: 0.04 } as const;

function bells(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  midis: readonly number[],
  stagger: number,
  o: { gain: number; decay: number; ratio: number; index: number },
): void {
  midis.forEach((midi, i) => playFmBell(ctx, dest, { freq: midiToHz(midi), time: time + i * stagger, ...o }));
}

/** Rising sine: the classic bubble shape, a resonance that sweeps up as it collapses. */
const bubblePop: OneShot = (ctx, dest, time, intensity) => {
  const freq = 380 + 620 * intensity;
  playTone(ctx, dest, {
    freq: freq * 2.4,
    waveform: 'sine',
    time,
    hold: 0.01,
    gain: 0.3,
    env: { attack: 0.002, decay: 0.07, sustain: 0, release: 0.03 },
    glide: { from: 1 / 2.4, time: 0.06 },
  });
};

const glassChime: OneShot = (ctx, dest, time, intensity) => {
  const lift = Math.round(intensity * LANDING.pitchRange);
  const root = LANDING.baseMidi + lift;
  const picks = [0, 2, 4].map((i) => root + (LANDING.pentatonic[(i + lift) % LANDING.pentatonic.length] ?? 0));
  bells(ctx, dest, time, picks, LANDING.stagger, { gain: 0.1 + 0.12 * intensity, decay: 1.4, ratio: LANDING.glassRatio, index: 1.1 });
  playNoise(ctx, dest, { time, hold: 0.01, gain: 0.08, env: short, filter: { type: 'lowpass', freq: 600 } });
};

const jump: OneShot = (ctx, dest, time, intensity) => {
  playNoise(ctx, dest, {
    time,
    hold: 0.04,
    gain: 0.05 + 0.05 * intensity,
    env: { attack: 0.01, decay: 0.12, sustain: 0, release: 0.05 },
    filter: { type: 'bandpass', freq: 700, q: 1.2, sweepTo: 2200 },
  });
};

const checkpoint: OneShot = (ctx, dest, time) => {
  bells(ctx, dest, time, [79, 83, 86, 91], 0.075, { gain: 0.16, decay: 1.8, ratio: 3.5, index: 1.8 });
  playTone(ctx, dest, { freq: midiToHz(67), waveform: 'triangle', time, hold: 0.5, gain: 0.08, env: ENVELOPES.pad });
};

const orbPickup: OneShot = (ctx, dest, time) => {
  playTone(ctx, dest, {
    freq: 1500,
    waveform: 'sine',
    time,
    hold: 0.25,
    gain: 0.14,
    env: { attack: 0.02, decay: 0.2, sustain: 0.4, release: 0.3 },
    glide: { from: 0.3, time: 0.3 },
    vibrato: { depth: 30, rate: 9 },
  });
  bells(ctx, dest, time + 0.18, [88, 95, 100], 0.05, { gain: 0.08, decay: 1.2, ratio: 4, index: 1.5 });
};

const orbDelivery: OneShot = (ctx, dest, time) => {
  const chord = [72, 76, 79, 83, 86];
  bells(ctx, dest, time, chord, 0.045, { gain: 0.12, decay: 2.6, ratio: 3.5, index: 2 });
  for (const midi of [60, 64, 67, 71]) {
    playTone(ctx, dest, {
      freq: midiToHz(midi),
      waveform: 'sawtooth',
      time,
      hold: 0.9,
      gain: 0.04,
      env: ENVELOPES.pad,
      filter: { type: 'lowpass', freq: 1600 },
    });
  }
};

const collectible: OneShot = (ctx, dest, time) => {
  const notes = [84, 86, 88, 91, 96];
  notes.forEach((midi, i) =>
    playTone(ctx, dest, {
      freq: midiToHz(midi),
      waveform: 'square',
      time: time + i * 0.06,
      hold: 0.04,
      gain: 0.06,
      env: ENVELOPES.pluck,
      filter: { type: 'lowpass', freq: 3400 },
    }),
  );
  bells(ctx, dest, time + 0.3, [96, 103], 0.04, { gain: 0.1, decay: 1.5, ratio: 3.5, index: 1.4 });
};

/** Clarity strike: glossy timbre collapsing into a flat sine. */
const strike = (level: 1 | 2): OneShot => (ctx, dest, time) => {
  const start = level === 1 ? 70 : 64;
  for (const detune of [-18, 18]) {
    playTone(ctx, dest, {
      freq: midiToHz(start),
      waveform: 'square',
      time,
      hold: 0.25,
      gain: 0.07,
      env: { attack: 0.005, decay: 0.2, sustain: 0.5, release: 0.25 },
      detune,
      glide: { from: 1.06, time: 0.3 },
      filter: { type: 'lowpass', freq: 400, envAmount: 6 },
    });
  }
  playTone(ctx, dest, {
    freq: midiToHz(start - (level === 1 ? 5 : 6)),
    waveform: 'sine',
    time: time + 0.2,
    hold: level === 1 ? 0.35 : 0.8,
    gain: 0.2,
    env: ENVELOPES.sine,
  });
  if (level === 2) {
    playNoise(ctx, dest, { time, hold: 0.4, gain: 0.08, env: ENVELOPES.lead, filter: { type: 'lowpass', freq: 2000, sweepTo: 120 } });
  }
};

const flattenerAlert: OneShot = (ctx, dest, time) => {
  for (const [i, midi] of [62, 57].entries()) {
    playTone(ctx, dest, { freq: midiToHz(midi), waveform: 'sine', time: time + i * 0.16, hold: 0.1, gain: 0.18, env: ENVELOPES.sine });
  }
};

/** A maglev passing at a distance: a low hum and air rush that swell, glide down in pitch and fade. */
const maglevPass: OneShot = (ctx, dest, time, intensity) => {
  const peak = MAGLEV.gain * (0.3 + 0.7 * intensity);
  const half = MAGLEV.seconds / 2;
  const env = { attack: half, decay: 0.01, sustain: 1, release: half };
  playTone(ctx, dest, {
    freq: MAGLEV.baseHz,
    waveform: 'sawtooth',
    time,
    hold: half,
    gain: peak * 0.5,
    env,
    glide: { from: MAGLEV.doppler, time: MAGLEV.seconds },
    filter: { type: 'lowpass', freq: 380 },
  });
  playNoise(ctx, dest, {
    time,
    hold: half,
    gain: peak,
    env,
    filter: { type: 'bandpass', freq: MAGLEV.noiseHz * MAGLEV.doppler, q: 0.7, sweepTo: MAGLEV.noiseHz / MAGLEV.doppler },
  });
};

const restoreBloom: OneShot = (ctx, dest, time) => {
  bells(ctx, dest, time, [74, 78, 81, 85, 88, 93], 0.06, { gain: 0.09, decay: 2.2, ratio: 3.5, index: 2 });
  playNoise(ctx, dest, { time, hold: 0.4, gain: 0.06, env: ENVELOPES.pad, filter: { type: 'bandpass', freq: 800, q: 1, sweepTo: 6000 } });
};

const routeFinish: OneShot = (ctx, dest, time) => {
  bells(ctx, dest, time, [72, 79, 84], 0.12, { gain: 0.14, decay: 1.8, ratio: 3.5, index: 2 });
  bells(ctx, dest, time + 0.36, [76, 79, 84, 88], 0, { gain: 0.1, decay: 2.4, ratio: 2, index: 1.5 });
};

const questComplete: OneShot = (ctx, dest, time) => {
  bells(ctx, dest, time, [67, 72, 76, 79, 84], 0.09, { gain: 0.12, decay: 2, ratio: 3.5, index: 1.6 });
};

export const SFX: Readonly<Record<SfxId, OneShot>> = {
  'bubble-pop': bubblePop,
  'glass-chime': glassChime,
  jump,
  checkpoint,
  'orb-pickup': orbPickup,
  'orb-delivery': orbDelivery,
  collectible,
  'strike-1': strike(1),
  'strike-2': strike(2),
  'flattener-alert': flattenerAlert,
  'maglev-pass': maglevPass,
  'restore-bloom': restoreBloom,
  'route-finish': routeFinish,
  'quest-complete': questComplete,
};

/** Glossy "tock": a damped resonant click, like tapping a polished plastic button. */
const uiClick: OneShot = (ctx, dest, time) => {
  playTone(ctx, dest, {
    freq: 1180,
    waveform: 'sine',
    time,
    hold: 0.005,
    gain: 0.32,
    env: short,
    glide: { from: 1.45, time: 0.018 },
  });
  playTone(ctx, dest, { freq: 2950, waveform: 'triangle', time, hold: 0.002, gain: 0.07, env: { ...short, decay: 0.02 } });
  playNoise(ctx, dest, {
    time,
    hold: 0.002,
    gain: 0.12,
    env: { attack: 0.001, decay: 0.012, sustain: 0, release: 0.01 },
    filter: { type: 'bandpass', freq: 4200, q: 3 },
  });
};

const uiHover: OneShot = (ctx, dest, time) => {
  playTone(ctx, dest, { freq: 2340, waveform: 'sine', time, hold: 0.004, gain: 0.07, env: short });
};

const uiConfirm: OneShot = (ctx, dest, time) => {
  bells(ctx, dest, time, [84, 91], 0.06, { gain: 0.12, decay: 0.9, ratio: 3.5, index: 1.2 });
  uiClick(ctx, dest, time, 1);
};

const uiBack: OneShot = (ctx, dest, time) => {
  for (const [i, midi] of [86, 79].entries()) {
    playTone(ctx, dest, { freq: midiToHz(midi), waveform: 'sine', time: time + i * 0.06, hold: 0.03, gain: 0.12, env: ENVELOPES.pluck });
  }
};

export const UI_SOUNDS: Readonly<Record<UiSoundId, OneShot>> = {
  click: uiClick,
  hover: uiHover,
  confirm: uiConfirm,
  back: uiBack,
};
