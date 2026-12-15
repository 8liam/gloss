import { midiToHz } from '../theory/theory';
import { createReverb } from '../synth/effects';
import { ENVELOPES } from '../synth/synth.config';
import { playFmBell, playTone } from '../synth/voices';
import { CHIME } from './chime.config';

/**
 * Schedule the startup chime at `time` into `dest`. Brings its own reverb,
 * so it renders the same in a live or offline context. Returns the end time.
 */
export function playChime(ctx: BaseAudioContext, dest: AudioNode, time: number): number {
  const dry = ctx.createGain();
  dry.gain.value = CHIME.dry;
  dry.connect(dest);
  const reverb = createReverb(ctx);
  const send = ctx.createGain();
  send.gain.value = CHIME.reverbSend;
  dry.connect(send).connect(reverb.input);
  reverb.output.connect(dest);

  const s = CHIME.string;
  // Strings share one lowpass that opens over the swell.
  const strings = ctx.createBiquadFilter();
  strings.type = 'lowpass';
  strings.Q.value = 0.6;
  strings.frequency.setValueAtTime(s.cutoffStart, time);
  strings.frequency.exponentialRampToValueAtTime(s.cutoffEnd, time + s.cutoffSweep);
  strings.connect(dry);
  for (const layer of CHIME.strings) {
    const env = { attack: layer.attack, decay: 0.3, sustain: 0.85, release: layer.release };
    for (const midi of layer.notes) {
      for (const detune of s.detuneCents) {
        playTone(ctx, strings, {
          freq: midiToHz(midi),
          waveform: 'sawtooth',
          time: time + layer.start,
          hold: layer.hold,
          gain: s.gain,
          env,
          detune,
          vibrato: { depth: s.vibratoCents, rate: s.vibratoHz },
        });
      }
    }
  }
  const h = CHIME.harp;
  h.notes.forEach((midi, i) => {
    const t = time + h.start + i * h.step;
    playTone(ctx, dry, {
      freq: midiToHz(midi),
      waveform: 'triangle',
      time: t,
      hold: 0.01,
      gain: h.gain,
      env: { ...ENVELOPES.pluck, decay: h.decay },
      filter: { type: 'lowpass', freq: h.cutoff, envAmount: 1 },
    });
    playTone(ctx, dry, {
      freq: midiToHz(midi + 12),
      waveform: 'sine',
      time: t,
      hold: 0.005,
      gain: h.gain * 0.25,
      env: { ...ENVELOPES.pluck, decay: h.decay * 0.5 },
    });
  });
  for (const bells of [CHIME.bells, CHIME.sparkle]) {
    bells.notes.forEach((midi, i) =>
      playFmBell(ctx, dry, {
        freq: midiToHz(midi),
        time: time + bells.start + i * bells.stagger,
        gain: bells.gain,
        decay: bells.decay,
        ratio: bells.ratio,
        index: bells.index,
      }),
    );
  }
  const b = CHIME.boom;
  playTone(ctx, dry, {
    freq: b.hz,
    waveform: 'sine',
    time: time + b.start,
    hold: b.hold,
    gain: b.gain,
    env: { attack: 0.01, decay: 0.6, sustain: 0.2, release: 0.8 },
    glide: { from: b.from, time: 0.15 },
  });
  const end = time + CHIME.duration;
  runAt(ctx, end + 1, () => {
    strings.disconnect();
    dry.disconnect();
    send.disconnect();
    reverb.output.disconnect();
  });
  return end;
}

/** Disconnect helper that works offline too: a silent source whose onended fires at `at`. */
function runAt(ctx: BaseAudioContext, at: number, fn: () => void): void {
  const marker = ctx.createConstantSource();
  marker.offset.value = 0;
  marker.onended = fn;
  marker.connect(ctx.destination);
  marker.start(at - 0.01 > ctx.currentTime ? at - 0.01 : ctx.currentTime);
  marker.stop(at);
}
