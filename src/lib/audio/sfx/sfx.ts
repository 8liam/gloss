import { midiToHz } from '../theory/theory';
import { ENVELOPES } from '../synth/synth.config';
import { playFmBell, playNoise, playTone } from '../synth/voices';
import {
  BUBBLE_POP,
  CHECKPOINT,
  COLLECTIBLE,
  FLATTENER_ALERT,
  GLASS_CHIME,
  JUMP,
  MAGLEV_PASS,
  ORB_DELIVERY,
  ORB_PICKUP,
  QUEST_COMPLETE,
  RESTORE_BLOOM,
  ROUTE_FINISH,
  SHORT_ENV,
  STRIKE,
  UI_BACK,
  UI_CLICK,
  UI_CONFIRM,
  UI_HOVER,
} from './sfx-params.config';
import { LANDING, MAGLEV, type SfxId, type UiSoundId } from './sfx.config';

/** A one-shot: context, destination, start time and a 0..1 intensity. */
export type OneShot = (ctx: BaseAudioContext, dest: AudioNode, time: number, intensity: number) => void;

interface BellVoicing {
  readonly gain: number;
  readonly decay: number;
  readonly ratio: number;
  readonly index: number;
}

function bells(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  midis: readonly number[],
  stagger: number,
  o: BellVoicing,
): void {
  midis.forEach((midi, i) => playFmBell(ctx, dest, { freq: midiToHz(midi), time: time + i * stagger, ...o }));
}

/** Rising sine: the classic bubble shape, a resonance that sweeps up as it collapses. */
const bubblePop: OneShot = (ctx, dest, time, intensity) => {
  const c = BUBBLE_POP;
  const freq = c.baseHz + c.rangeHz * intensity;
  playTone(ctx, dest, {
    freq: freq * c.glideRatio,
    waveform: 'sine',
    time,
    hold: c.hold,
    gain: c.gain,
    env: c.env,
    glide: { from: 1 / c.glideRatio, time: c.glideTime },
  });
};

const glassChime: OneShot = (ctx, dest, time, intensity) => {
  const c = GLASS_CHIME;
  const lift = Math.round(intensity * LANDING.pitchRange);
  const root = LANDING.baseMidi + lift;
  const picks = c.chordSteps.map((i) => root + (LANDING.pentatonic[(i + lift) % LANDING.pentatonic.length] ?? 0));
  bells(ctx, dest, time, picks, LANDING.stagger, {
    gain: c.gainBase + c.gainRange * intensity,
    decay: c.decay,
    ratio: LANDING.glassRatio,
    index: c.index,
  });
  playNoise(ctx, dest, { time, hold: c.noise.hold, gain: c.noise.gain, env: SHORT_ENV, filter: { type: 'lowpass', freq: c.noise.cutoff } });
};

const jump: OneShot = (ctx, dest, time, intensity) => {
  const c = JUMP;
  playNoise(ctx, dest, {
    time,
    hold: c.hold,
    gain: c.gainBase + c.gainRange * intensity,
    env: c.env,
    filter: { type: 'bandpass', freq: c.filter.freq, q: c.filter.q, sweepTo: c.filter.sweepTo },
  });
};

const checkpoint: OneShot = (ctx, dest, time) => {
  const c = CHECKPOINT;
  bells(ctx, dest, time, c.bellMidis, c.stagger, c.bell);
  playTone(ctx, dest, { freq: midiToHz(c.pad.midi), waveform: 'triangle', time, hold: c.pad.hold, gain: c.pad.gain, env: ENVELOPES.pad });
};

const orbPickup: OneShot = (ctx, dest, time) => {
  const c = ORB_PICKUP;
  playTone(ctx, dest, {
    freq: c.zip.hz,
    waveform: 'sine',
    time,
    hold: c.zip.hold,
    gain: c.zip.gain,
    env: c.zip.env,
    glide: c.zip.glide,
    vibrato: c.zip.vibrato,
  });
  bells(ctx, dest, time + c.bellDelay, c.bellMidis, c.stagger, c.bell);
};

const orbDelivery: OneShot = (ctx, dest, time) => {
  const c = ORB_DELIVERY;
  bells(ctx, dest, time, c.bellMidis, c.stagger, c.bell);
  for (const midi of c.padMidis) {
    playTone(ctx, dest, {
      freq: midiToHz(midi),
      waveform: 'sawtooth',
      time,
      hold: c.pad.hold,
      gain: c.pad.gain,
      env: ENVELOPES.pad,
      filter: { type: 'lowpass', freq: c.pad.cutoff },
    });
  }
};

const collectible: OneShot = (ctx, dest, time) => {
  const c = COLLECTIBLE;
  c.midis.forEach((midi, i) =>
    playTone(ctx, dest, {
      freq: midiToHz(midi),
      waveform: 'square',
      time: time + i * c.stagger,
      hold: c.hold,
      gain: c.gain,
      env: ENVELOPES.pluck,
      filter: { type: 'lowpass', freq: c.cutoff },
    }),
  );
  bells(ctx, dest, time + c.bellDelay, c.bellMidis, c.bellStagger, c.bell);
};

/** Clarity strike: glossy timbre collapsing into a flat sine. */
const strike = (level: 1 | 2): OneShot => (ctx, dest, time) => {
  const c = STRIKE;
  const start = c.startMidi[level];
  for (const detune of c.detunes) {
    playTone(ctx, dest, {
      freq: midiToHz(start),
      waveform: 'square',
      time,
      hold: c.square.hold,
      gain: c.square.gain,
      env: c.square.env,
      detune,
      glide: { from: c.square.glideFrom, time: c.square.glideTime },
      filter: { type: 'lowpass', freq: c.square.cutoff, envAmount: c.square.envAmount },
    });
  }
  playTone(ctx, dest, {
    freq: midiToHz(start - c.sineDrop[level]),
    waveform: 'sine',
    time: time + c.sine.delay,
    hold: c.sineHold[level],
    gain: c.sine.gain,
    env: ENVELOPES.sine,
  });
  if (level === 2) {
    playNoise(ctx, dest, {
      time,
      hold: c.noise.hold,
      gain: c.noise.gain,
      env: ENVELOPES.lead,
      filter: { type: 'lowpass', freq: c.noise.cutoff, sweepTo: c.noise.sweepTo },
    });
  }
};

const flattenerAlert: OneShot = (ctx, dest, time) => {
  const c = FLATTENER_ALERT;
  for (const [i, midi] of c.midis.entries()) {
    playTone(ctx, dest, { freq: midiToHz(midi), waveform: 'sine', time: time + i * c.stagger, hold: c.hold, gain: c.gain, env: ENVELOPES.sine });
  }
};

/** A maglev passing at a distance: a low hum and air rush that swell, glide down in pitch and fade. */
const maglevPass: OneShot = (ctx, dest, time, intensity) => {
  const c = MAGLEV_PASS;
  const peak = MAGLEV.gain * (c.gainFloor + c.gainSpan * intensity);
  const half = MAGLEV.seconds / 2;
  const env = { attack: half, decay: c.swellDecay, sustain: 1, release: half };
  playTone(ctx, dest, {
    freq: MAGLEV.baseHz,
    waveform: 'sawtooth',
    time,
    hold: half,
    gain: peak * c.humShare,
    env,
    glide: { from: MAGLEV.doppler, time: MAGLEV.seconds },
    filter: { type: 'lowpass', freq: c.humCutoff },
  });
  playNoise(ctx, dest, {
    time,
    hold: half,
    gain: peak,
    env,
    filter: { type: 'bandpass', freq: MAGLEV.noiseHz * MAGLEV.doppler, q: c.noiseQ, sweepTo: MAGLEV.noiseHz / MAGLEV.doppler },
  });
};

const restoreBloom: OneShot = (ctx, dest, time) => {
  const c = RESTORE_BLOOM;
  bells(ctx, dest, time, c.bellMidis, c.stagger, c.bell);
  playNoise(ctx, dest, {
    time,
    hold: c.noise.hold,
    gain: c.noise.gain,
    env: ENVELOPES.pad,
    filter: { type: 'bandpass', freq: c.noise.freq, q: c.noise.q, sweepTo: c.noise.sweepTo },
  });
};

const routeFinish: OneShot = (ctx, dest, time) => {
  const c = ROUTE_FINISH;
  bells(ctx, dest, time, c.firstMidis, c.stagger, c.first);
  bells(ctx, dest, time + c.secondDelay, c.secondMidis, 0, c.second);
};

const questComplete: OneShot = (ctx, dest, time) => {
  const c = QUEST_COMPLETE;
  bells(ctx, dest, time, c.midis, c.stagger, c.bell);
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
  const c = UI_CLICK;
  playTone(ctx, dest, { freq: c.tock.hz, waveform: 'sine', time, hold: c.tock.hold, gain: c.tock.gain, env: SHORT_ENV, glide: c.tock.glide });
  playTone(ctx, dest, {
    freq: c.ping.hz,
    waveform: 'triangle',
    time,
    hold: c.ping.hold,
    gain: c.ping.gain,
    env: { ...SHORT_ENV, decay: c.ping.decay },
  });
  playNoise(ctx, dest, {
    time,
    hold: c.tick.hold,
    gain: c.tick.gain,
    env: c.tick.env,
    filter: { type: 'bandpass', freq: c.tick.freq, q: c.tick.q },
  });
};

const uiHover: OneShot = (ctx, dest, time) => {
  playTone(ctx, dest, { freq: UI_HOVER.hz, waveform: 'sine', time, hold: UI_HOVER.hold, gain: UI_HOVER.gain, env: SHORT_ENV });
};

const uiConfirm: OneShot = (ctx, dest, time) => {
  bells(ctx, dest, time, UI_CONFIRM.bellMidis, UI_CONFIRM.stagger, UI_CONFIRM.bell);
  uiClick(ctx, dest, time, 1);
};

const uiBack: OneShot = (ctx, dest, time) => {
  const c = UI_BACK;
  for (const [i, midi] of c.midis.entries()) {
    playTone(ctx, dest, { freq: midiToHz(midi), waveform: 'sine', time: time + i * c.stagger, hold: c.hold, gain: c.gain, env: ENVELOPES.pluck });
  }
};

export const UI_SOUNDS: Readonly<Record<UiSoundId, OneShot>> = {
  click: uiClick,
  hover: uiHover,
  confirm: uiConfirm,
  back: uiBack,
};
