import type { AudioBus, AudioSettings } from '../../contracts';
import { glideParam } from '../synth/voices';
import { AUDIO_BUSES, BUS_SMOOTHING, LIMITER, PAUSE_DUCK, SOFT_CLIP } from './buses.config';

export interface Buses {
  readonly master: GainNode;
  readonly music: GainNode;
  readonly sfx: GainNode;
  readonly ui: GainNode;
  readonly ambience: GainNode;
  /** Music input: a lowpass in front of the music bus that muffles it while paused. */
  readonly musicDuck: BiquadFilterNode;
  setVolumes(settings: AudioSettings): void;
  setPaused(paused: boolean): void;
  dispose(): void;
}

/** Tanh curve with unity slope at zero: gentle on quiet signal, bounded by `ceiling` on loud. */
function softClipCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(SOFT_CLIP.curveSize);
  const last = SOFT_CLIP.curveSize - 1;
  for (let i = 0; i <= last; i++) {
    const x = (i / last) * 2 - 1;
    curve[i] = SOFT_CLIP.ceiling * Math.tanh(x / SOFT_CLIP.ceiling);
  }
  return curve;
}

/** master -> limiter -> soft clip -> destination; music, sfx, ui and ambience feed master. */
export function createBuses(ctx: BaseAudioContext, dest: AudioNode, settings: AudioSettings): Buses {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = LIMITER.threshold;
  limiter.knee.value = LIMITER.knee;
  limiter.ratio.value = LIMITER.ratio;
  limiter.attack.value = LIMITER.attack;
  limiter.release.value = LIMITER.release;
  const clip = ctx.createWaveShaper();
  clip.curve = softClipCurve();
  clip.oversample = SOFT_CLIP.oversample;
  const master = ctx.createGain();
  master.connect(limiter).connect(clip).connect(dest);
  const child = (): GainNode => {
    const g = ctx.createGain();
    g.connect(master);
    return g;
  };
  const music = child();
  const sfx = child();
  const ui = child();
  const ambience = child();
  // Pausing muffles the music through this lowpass rather than stopping it.
  const musicDuck = ctx.createBiquadFilter();
  musicDuck.type = 'lowpass';
  musicDuck.frequency.value = PAUSE_DUCK.openHz;
  musicDuck.connect(music);
  const all: Record<AudioBus, GainNode> = { master, music, sfx, ui, ambience };
  const setVolumes = (s: AudioSettings): void => {
    for (const bus of AUDIO_BUSES) {
      glideParam(all[bus].gain, s[bus], ctx.currentTime, BUS_SMOOTHING);
    }
  };
  for (const bus of AUDIO_BUSES) all[bus].gain.value = settings[bus];
  return {
    master,
    music,
    sfx,
    ui,
    ambience,
    musicDuck,
    setVolumes,
    setPaused(paused) {
      glideParam(musicDuck.frequency, paused ? PAUSE_DUCK.duckedHz : PAUSE_DUCK.openHz, ctx.currentTime, BUS_SMOOTHING);
    },
    dispose() {
      for (const node of [limiter, clip, musicDuck, ...Object.values(all)]) node.disconnect();
    },
  };
}
