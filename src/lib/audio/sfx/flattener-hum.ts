import type { Vec3Tuple } from '../../contracts';
import { createPanner, setPannerPosition } from '../spatial/spatial';
import { glideParam } from '../synth/voices';
import { FLATTENER_HUM } from './sfx.config';

export interface FlattenerHum {
  setPosition(position: Vec3Tuple): void;
  setHunting(hunting: boolean): void;
  dispose(): void;
}

/**
 * A Flattener's presence: plain sines (the Clarity sound) wobbling in level,
 * faster when it hunts, through an HRTF panner.
 */
export function createFlattenerHum(ctx: BaseAudioContext, dest: AudioNode, position: Vec3Tuple): FlattenerHum {
  const c = FLATTENER_HUM;
  const panner = createPanner(ctx);
  setPannerPosition(ctx, panner, position, false);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = c.cutoff;
  const wobble = ctx.createGain();
  wobble.gain.value = 1 - c.wobbleDepth;
  const lfo = ctx.createOscillator();
  const lfoDepth = ctx.createGain();
  lfo.frequency.value = c.wobbleHz;
  lfoDepth.gain.value = c.wobbleDepth;
  lfo.connect(lfoDepth).connect(wobble.gain);
  const level = ctx.createGain();
  level.gain.value = 0;
  const oscillators = c.tones.map((hz) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = hz;
    osc.connect(filter);
    return osc;
  });
  filter.connect(wobble).connect(level).connect(panner).connect(dest);
  for (const osc of [...oscillators, lfo]) osc.start();
  glideParam(level.gain, c.gain, ctx.currentTime, c.smoothing);
  return {
    setPosition(p) {
      setPannerPosition(ctx, panner, p);
    },
    setHunting(hunting) {
      const now = ctx.currentTime;
      glideParam(level.gain, hunting ? c.huntingGain : c.gain, now, c.smoothing);
      glideParam(lfo.frequency, hunting ? c.huntingWobbleHz : c.wobbleHz, now, c.smoothing);
    },
    dispose() {
      const now = ctx.currentTime;
      glideParam(level.gain, 0, now, c.smoothing * c.fadeScale);
      const stopAt = now + c.smoothing * c.stopScale;
      for (const osc of [...oscillators, lfo]) osc.stop(stopAt);
      lfo.onended = () => {
        for (const node of [...oscillators, lfo, lfoDepth, filter, wobble, level, panner]) node.disconnect();
      };
    },
  };
}
