import type { AreaId, AudioSettings } from '../contracts';
import { createBuses } from './buses/buses';
import { playChime } from './chime/chime';
import { CHIME } from './chime/chime.config';
import { createScore } from './score/score';
import { SFX } from './sfx/sfx';
import type { SfxId } from './sfx/sfx.config';
import { createReverb } from './synth/effects';
import { OFFLINE } from './offline.config';

/** Offline renders, for the audio lab, tests and anyone who wants a waveform without speakers. */

function offlineContext(seconds: number): OfflineAudioContext {
  return new OfflineAudioContext(OFFLINE.channels, Math.ceil(seconds * OFFLINE.sampleRate), OFFLINE.sampleRate);
}

export function renderChime(): Promise<AudioBuffer> {
  const ctx = offlineContext(CHIME.duration + OFFLINE.tail);
  playChime(ctx, ctx.destination, 0);
  return ctx.startRendering();
}

/** Full-scale volumes: the worst case the master limiter has to hold. */
const FULL_VOLUME: AudioSettings = { master: 1, music: 1, sfx: 1, ui: 1, ambience: 1 };

/** The chime, stacked `layers` times, through the real bus chain (master limiter and soft clip). */
export function renderChimeThroughMaster(layers: number): Promise<AudioBuffer> {
  const ctx = offlineContext(CHIME.duration + OFFLINE.tail);
  const buses = createBuses(ctx, ctx.destination, FULL_VOLUME);
  for (let i = 0; i < layers; i++) playChime(ctx, buses.ui, 0);
  return ctx.startRendering();
}

export function renderSfx(id: SfxId, intensity = 1): Promise<AudioBuffer> {
  const ctx = offlineContext(OFFLINE.sfxSeconds);
  SFX[id](ctx, ctx.destination, 0, intensity);
  return ctx.startRendering();
}

export interface ScoreRenderOptions {
  readonly seconds: number;
  readonly speed: number;
  readonly gloss: number;
  readonly flatness: number;
}

export function renderScore(area: AreaId, options: ScoreRenderOptions): Promise<AudioBuffer> {
  const ctx = offlineContext(options.seconds + OFFLINE.tail);
  const reverb = createReverb(ctx);
  reverb.output.connect(ctx.destination);
  const score = createScore(ctx, ctx.destination, reverb.input, area);
  score.setMix({ speed: options.speed, gloss: options.gloss });
  score.setFlatness(options.flatness);
  score.scheduleRange(0, options.seconds);
  return ctx.startRendering();
}

/** Root-mean-square level over all channels. */
export function bufferRms(buffer: AudioBuffer): number {
  let sum = 0;
  let count = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (const sample of data) sum += sample * sample;
    count += data.length;
  }
  return count === 0 ? 0 : Math.sqrt(sum / count);
}

export function bufferPeak(buffer: AudioBuffer): number {
  let peak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    for (const sample of buffer.getChannelData(c)) peak = Math.max(peak, Math.abs(sample));
  }
  return peak;
}
