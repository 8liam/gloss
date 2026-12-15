import { createRng } from '../sequencer/rng';
import { ECHO, REVERB } from './synth.config';

export interface EffectChain {
  readonly input: AudioNode;
  readonly output: AudioNode;
}

/**
 * Convolution reverb with an impulse response generated in code: stereo
 * seeded noise under an exponential decay. No recorded IR.
 */
export function createReverb(ctx: BaseAudioContext): EffectChain {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * REVERB.seconds);
  const preDelay = Math.floor(rate * REVERB.preDelay);
  const ir = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = ir.getChannelData(channel);
    const rng = createRng(REVERB.seed + channel);
    for (let i = preDelay; i < length; i++) {
      const t = (i - preDelay) / length;
      data[i] = (rng.next() * 2 - 1) * (1 - t) ** REVERB.decay;
    }
  }
  const convolver = ctx.createConvolver();
  convolver.buffer = ir;
  const damping = ctx.createBiquadFilter();
  damping.type = 'lowpass';
  damping.frequency.value = REVERB.damping;
  convolver.connect(damping);
  return { input: convolver, output: damping };
}

/** Damped feedback delay, dotted-eighth-ish, for bell shimmer. */
export function createEcho(ctx: BaseAudioContext): EffectChain {
  const input = ctx.createGain();
  const delay = ctx.createDelay(2);
  const feedback = ctx.createGain();
  const damping = ctx.createBiquadFilter();
  const wet = ctx.createGain();
  delay.delayTime.value = ECHO.time;
  feedback.gain.value = ECHO.feedback;
  damping.type = 'lowpass';
  damping.frequency.value = ECHO.damping;
  wet.gain.value = ECHO.wet;
  input.connect(delay);
  delay.connect(damping).connect(feedback).connect(delay);
  damping.connect(wet);
  return { input, output: wet };
}
