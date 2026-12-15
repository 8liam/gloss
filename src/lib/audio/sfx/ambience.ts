import type { AreaId } from '../../contracts';
import { normaliseSpeed } from '../mix/mix';
import { createRng } from '../sequencer/rng';
import { createNoiseLoop, glideParam } from '../synth/voices';
import { AMBIENCE, AREA_AMBIENCE } from './sfx.config';
import { SFX } from './sfx';

export interface Ambience {
  setArea(area: AreaId): void;
  /** Per-frame: speed in u/s drives the wind; random bubbles and maglevs tick over. */
  update(speed: number, dt: number): void;
  setPaused(paused: boolean): void;
  dispose(): void;
}

/**
 * Looping beds: wind (sfx bus, scales with speed), water swell and server
 * hum (ambience bus, per area), with random bubble pops and distant maglevs.
 */
export function createAmbience(ctx: BaseAudioContext, ambienceBus: AudioNode, sfxBus: AudioNode, initialArea: AreaId): Ambience {
  const a = AMBIENCE;
  const rng = createRng(a.seed);
  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [];
  const track = <T extends AudioNode>(node: T): T => {
    nodes.push(node);
    return node;
  };

  // Wind: band-passed noise whose centre and level rise with speed, plus a gust LFO.
  const windSrc = createNoiseLoop(ctx);
  const windFilter = track(ctx.createBiquadFilter());
  windFilter.type = 'bandpass';
  windFilter.Q.value = a.wind.q;
  windFilter.frequency.value = a.wind.baseHz;
  const windGain = track(ctx.createGain());
  windGain.gain.value = 0;
  const gust = ctx.createOscillator();
  const gustDepth = track(ctx.createGain());
  gust.frequency.value = a.wind.gustHz;
  gustDepth.gain.value = a.wind.gustDepth;
  gust.connect(gustDepth).connect(windFilter.frequency);
  const hissFilter = track(ctx.createBiquadFilter());
  hissFilter.type = 'highpass';
  hissFilter.frequency.value = a.wind.hissHz;
  const hissGain = track(ctx.createGain());
  hissGain.gain.value = 0;
  windSrc.connect(windFilter).connect(windGain).connect(sfxBus);
  windSrc.connect(hissFilter).connect(hissGain).connect(sfxBus);

  // Water: low rumble with a slow swell, and a faint high shimmer.
  const waterSrc = createNoiseLoop(ctx);
  const waterFilter = track(ctx.createBiquadFilter());
  waterFilter.type = 'lowpass';
  waterFilter.frequency.value = a.water.cutoff;
  const waterSwell = track(ctx.createGain());
  waterSwell.gain.value = 1 - a.water.swellDepth;
  const swellLfo = ctx.createOscillator();
  const swellDepth = track(ctx.createGain());
  swellLfo.frequency.value = a.water.swellHz;
  swellDepth.gain.value = a.water.swellDepth;
  swellLfo.connect(swellDepth).connect(waterSwell.gain);
  const shimmerFilter = track(ctx.createBiquadFilter());
  shimmerFilter.type = 'bandpass';
  shimmerFilter.frequency.value = a.water.shimmerHz;
  const shimmerGain = track(ctx.createGain());
  shimmerGain.gain.value = a.water.shimmerGain;
  const waterGain = track(ctx.createGain());
  waterGain.gain.value = 0;
  waterSrc.connect(waterFilter).connect(waterSwell).connect(waterGain);
  waterSrc.connect(shimmerFilter).connect(shimmerGain).connect(waterSwell);
  waterGain.connect(ambienceBus);

  // Server hum: mains-like sine pair plus air.
  const hum = ctx.createOscillator();
  const humOctave = ctx.createOscillator();
  hum.frequency.value = a.hum.hz;
  humOctave.frequency.value = a.hum.hz * 2;
  const humGain = track(ctx.createGain());
  humGain.gain.value = 0;
  const airFilter = track(ctx.createBiquadFilter());
  airFilter.type = 'bandpass';
  airFilter.frequency.value = a.hum.airHz;
  const airGain = track(ctx.createGain());
  airGain.gain.value = a.hum.airGain / a.hum.gain;
  hum.connect(humGain);
  humOctave.connect(humGain);
  waterSrc.connect(airFilter).connect(airGain).connect(humGain);
  humGain.connect(ambienceBus);

  sources.push(windSrc, gust, waterSrc, swellLfo, hum, humOctave);
  for (const src of sources) src.start();
  nodes.push(...sources);

  let area = initialArea;
  let paused = false;
  let maglevIn = rng.range(a.maglevEvery[0], a.maglevEvery[1]) * a.firstMaglevFraction;

  const applyArea = (): void => {
    const level = AREA_AMBIENCE[area];
    const now = ctx.currentTime;
    const mute = paused ? 0 : 1;
    glideParam(waterGain.gain, level.water * a.water.gain * mute, now, a.smoothing * a.areaSmoothingScale);
    glideParam(humGain.gain, level.hum * a.hum.gain * mute, now, a.smoothing * a.areaSmoothingScale);
  };
  applyArea();

  return {
    setArea(next) {
      area = next;
      applyArea();
    },
    update(speed, dt) {
      const s = paused ? 0 : normaliseSpeed(speed);
      const now = ctx.currentTime;
      glideParam(windFilter.frequency, a.wind.baseHz + a.wind.speedHz * s, now, a.smoothing);
      glideParam(windGain.gain, a.wind.gain * s ** a.windGainExponent, now, a.smoothing);
      glideParam(hissGain.gain, a.wind.hissGain * s ** a.hissExponent, now, a.smoothing);
      if (paused) return;
      const level = AREA_AMBIENCE[area];
      if (level.bubbles > 0 && rng.chance(level.bubbles * a.bubbleRate * dt)) {
        SFX['bubble-pop'](ctx, ambienceBus, now + a.eventLead, rng.next());
      }
      if (level.maglev > 0) {
        maglevIn -= dt;
        if (maglevIn <= 0) {
          SFX['maglev-pass'](ctx, ambienceBus, now + a.eventLead, level.maglev);
          maglevIn = rng.range(a.maglevEvery[0], a.maglevEvery[1]) / level.maglev;
        }
      }
    },
    setPaused(value) {
      paused = value;
      applyArea();
    },
    dispose() {
      for (const src of sources) src.stop();
      for (const node of nodes) node.disconnect();
    },
  };
}
