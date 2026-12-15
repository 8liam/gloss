import { createRng } from '../sequencer/rng';
import { DEFAULT_Q, FM_BELL, MIN_RAMP, NOISE_OFFSET_RATE, NOISE_SECONDS, NOISE_SEED, SILENCE, type Adsr } from './synth.config';

/**
 * Building blocks. Every function takes the context and destination, so the
 * same code runs live and inside an OfflineAudioContext.
 */

export interface ToneOptions {
  readonly freq: number;
  readonly waveform: OscillatorType;
  /** Start time, context seconds. */
  readonly time: number;
  /** Seconds the note is held before release. */
  readonly hold: number;
  readonly gain: number;
  readonly env: Adsr;
  readonly detune?: number;
  readonly filter?: { readonly type: BiquadFilterType; readonly freq: number; readonly q?: number; readonly envAmount?: number };
  /** Vibrato depth in cents and rate in Hz. */
  readonly vibrato?: { readonly depth: number; readonly rate: number };
  /** Pitch glide: start at freq * from, settle over `time` seconds. */
  readonly glide?: { readonly from: number; readonly time: number };
}

/** Shape an AudioParam with ADSR. Returns the time the release ends. */
export function applyAdsr(param: AudioParam, time: number, hold: number, peak: number, env: Adsr): number {
  const attackEnd = time + Math.max(MIN_RAMP, env.attack);
  const decayEnd = attackEnd + Math.max(MIN_RAMP, env.decay);
  const sustainLevel = Math.max(SILENCE, peak * env.sustain);
  const releaseStart = Math.max(attackEnd, time + hold);
  const releaseEnd = releaseStart + Math.max(MIN_RAMP, env.release);
  param.cancelScheduledValues(time);
  param.setValueAtTime(SILENCE, time);
  param.linearRampToValueAtTime(Math.max(SILENCE, peak), attackEnd);
  if (releaseStart > decayEnd) {
    param.exponentialRampToValueAtTime(sustainLevel, decayEnd);
    param.setValueAtTime(sustainLevel, releaseStart);
  } else {
    param.exponentialRampToValueAtTime(sustainLevel, releaseStart);
  }
  param.exponentialRampToValueAtTime(SILENCE, releaseEnd);
  param.setValueAtTime(0, releaseEnd + MIN_RAMP);
  return releaseEnd + MIN_RAMP;
}

/** Latest scheduled end per destination node, so callers can free per-shot nodes once the sound is over. */
const scheduledEnds = new WeakMap<AudioNode, number>();

function recordEnd(dest: AudioNode, end: number): void {
  scheduledEnds.set(dest, Math.max(scheduledEnds.get(dest) ?? 0, end));
}

/** Time the last sound sent to `dest` stops (context seconds), or 0 when nothing was. */
export function scheduledEnd(dest: AudioNode): number {
  return scheduledEnds.get(dest) ?? 0;
}

/** Run `fn` at context time `at`. Works offline too: a silent source whose onended fires then. */
export function runAt(ctx: BaseAudioContext, at: number, fn: () => void): void {
  const marker = ctx.createConstantSource();
  marker.offset.value = 0;
  marker.onended = fn;
  marker.connect(ctx.destination);
  marker.start(Math.max(ctx.currentTime, at - MIN_RAMP));
  marker.stop(Math.max(ctx.currentTime, at));
}

/** Disconnect a chain once its source has ended. */
function cleanupOnEnd(source: AudioScheduledSourceNode, nodes: readonly AudioNode[]): void {
  source.onended = () => {
    for (const node of nodes) node.disconnect();
  };
}

export interface ToneHandle {
  /** Fade the note out over MIN_RAMP from `at` and stop it, vibrato included. */
  stop(at: number): void;
}

export function playTone(ctx: BaseAudioContext, dest: AudioNode, o: ToneOptions): ToneHandle {
  const osc = ctx.createOscillator();
  osc.type = o.waveform;
  osc.frequency.setValueAtTime(o.glide ? o.freq * o.glide.from : o.freq, o.time);
  if (o.glide) osc.frequency.exponentialRampToValueAtTime(o.freq, o.time + Math.max(MIN_RAMP, o.glide.time));
  if (o.detune) osc.detune.setValueAtTime(o.detune, o.time);
  const amp = ctx.createGain();
  const end = applyAdsr(amp.gain, o.time, o.hold, o.gain, o.env);
  const nodes: AudioNode[] = [osc, amp];
  let vibratoLfo: OscillatorNode | null = null;
  let head: AudioNode = osc;
  if (o.filter) {
    const filter = ctx.createBiquadFilter();
    filter.type = o.filter.type;
    filter.Q.value = o.filter.q ?? DEFAULT_Q;
    const base = o.filter.freq;
    if (o.filter.envAmount) {
      filter.frequency.setValueAtTime(base * (1 + o.filter.envAmount), o.time);
      filter.frequency.exponentialRampToValueAtTime(base, o.time + o.env.attack + o.env.decay + MIN_RAMP);
    } else {
      filter.frequency.setValueAtTime(base, o.time);
    }
    head.connect(filter);
    head = filter;
    nodes.push(filter);
  }
  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = o.vibrato.rate;
    depth.gain.value = o.vibrato.depth;
    lfo.connect(depth).connect(osc.detune);
    lfo.start(o.time);
    lfo.stop(end);
    vibratoLfo = lfo;
    nodes.push(lfo, depth);
  }
  head.connect(amp).connect(dest);
  osc.start(o.time);
  osc.stop(end);
  recordEnd(dest, end);
  cleanupOnEnd(osc, nodes);
  return {
    stop(at) {
      const stopAt = at + MIN_RAMP;
      amp.gain.cancelScheduledValues(at);
      amp.gain.setValueAtTime(amp.gain.value, at);
      amp.gain.linearRampToValueAtTime(0, stopAt);
      osc.stop(stopAt);
      vibratoLfo?.stop(stopAt);
    },
  };
}

export interface BellOptions {
  readonly freq: number;
  readonly time: number;
  readonly gain: number;
  /** Seconds to fade to silence. */
  readonly decay: number;
  /** Modulator / carrier frequency ratio. Non-integer ratios ring like metal or glass. */
  readonly ratio: number;
  /** Modulation index at the strike; it decays faster than the tone, so the bell mellows. */
  readonly index: number;
}

/** Two-operator FM bell. */
export function playFmBell(ctx: BaseAudioContext, dest: AudioNode, o: BellOptions): void {
  const carrier = ctx.createOscillator();
  const modulator = ctx.createOscillator();
  const modGain = ctx.createGain();
  const amp = ctx.createGain();
  carrier.frequency.value = o.freq;
  modulator.frequency.value = o.freq * o.ratio;
  const end = o.time + o.decay;
  modGain.gain.setValueAtTime(o.freq * o.index, o.time);
  modGain.gain.exponentialRampToValueAtTime(Math.max(SILENCE, o.freq * o.index * FM_BELL.indexFloor), o.time + o.decay * FM_BELL.indexDecayFraction);
  amp.gain.setValueAtTime(SILENCE, o.time);
  amp.gain.linearRampToValueAtTime(o.gain, o.time + MIN_RAMP);
  amp.gain.exponentialRampToValueAtTime(SILENCE, end);
  modulator.connect(modGain).connect(carrier.frequency);
  carrier.connect(amp).connect(dest);
  modulator.start(o.time);
  carrier.start(o.time);
  modulator.stop(end + MIN_RAMP);
  carrier.stop(end + MIN_RAMP);
  recordEnd(dest, end + MIN_RAMP);
  cleanupOnEnd(carrier, [carrier, modulator, modGain, amp]);
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Shared seeded white-noise buffer, one per context. */
export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseBuffers.get(ctx);
  if (cached) return cached;
  const length = Math.floor(ctx.sampleRate * NOISE_SECONDS);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rng = createRng(NOISE_SEED);
  for (let i = 0; i < length; i++) data[i] = rng.next() * 2 - 1;
  noiseBuffers.set(ctx, buffer);
  return buffer;
}

export interface NoiseOptions {
  readonly time: number;
  readonly hold: number;
  readonly gain: number;
  readonly env: Adsr;
  readonly filter: { readonly type: BiquadFilterType; readonly freq: number; readonly q?: number; readonly sweepTo?: number };
}

export function playNoise(ctx: BaseAudioContext, dest: AudioNode, o: NoiseOptions): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = o.filter.type;
  filter.Q.value = o.filter.q ?? DEFAULT_Q;
  filter.frequency.setValueAtTime(o.filter.freq, o.time);
  const amp = ctx.createGain();
  const end = applyAdsr(amp.gain, o.time, o.hold, o.gain, o.env);
  if (o.filter.sweepTo) filter.frequency.exponentialRampToValueAtTime(o.filter.sweepTo, end);
  src.connect(filter).connect(amp).connect(dest);
  src.start(o.time, (o.time * NOISE_OFFSET_RATE) % NOISE_SECONDS);
  src.stop(end);
  recordEnd(dest, end);
  cleanupOnEnd(src, [src, filter, amp]);
}

/** Looping noise source for ambience beds. The caller owns its lifetime. */
export function createNoiseLoop(ctx: BaseAudioContext): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  return src;
}

/** Smoothly move a param to a value without zipper noise. */
export function glideParam(param: AudioParam, value: number, now: number, timeConstant: number): void {
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.setTargetAtTime(value, now, timeConstant);
}
