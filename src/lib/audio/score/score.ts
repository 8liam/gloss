import type { AreaId } from '../../contracts';
import { flatCrossfade, stemGains } from '../mix/mix';
import { generateArrangement } from '../sequencer/patterns';
import { createStepScheduler, type StepScheduler } from '../sequencer/scheduler';
import { STEPS_PER_BAR } from '../sequencer/sequencer.config';
import { stepSeconds, swingOffset } from '../sequencer/timing';
import { createEcho } from '../synth/effects';
import { glideParam } from '../synth/voices';
import { AREA_MUSIC } from './areas.config';
import {
  playBass,
  playBell,
  playDrum,
  playFlatKick,
  playFlatNote,
  playLead,
  playPad,
  type PlayContext,
} from './instruments';
import { INSTRUMENT, REVERB_SEND, SCORE_TIMING } from './score.config';
import { STEM_IDS, type Arrangement, type MelodicStemId, type MixInput, type NoteEvent, type StemId } from './score.types';

export interface Score {
  /** Start the live scheduler (needs a realtime context). */
  start(): void;
  stop(): void;
  setArea(area: AreaId): void;
  readonly area: AreaId;
  setMix(input: MixInput): void;
  setFlatness(flatness: number): void;
  /** Book every step in [from, to). For offline rendering and tests. */
  scheduleRange(from: number, to: number): void;
  dispose(): void;
}

interface StemNodes {
  readonly rich: GainNode;
  readonly flat: GainNode;
  readonly level: GainNode;
}

const MELODIC_PLAYERS = {
  pad: playPad,
  bells: playBell,
  bass: playBass,
  lead: playLead,
} as const satisfies Record<MelodicStemId, (note: NoteEvent, p: PlayContext) => void>;

const FLAT_STEM_GAIN = {
  pad: INSTRUMENT.flat.padGain,
  bells: INSTRUMENT.flat.gain,
  bass: INSTRUMENT.flat.bassGain,
  lead: INSTRUMENT.flat.gain,
} as const satisfies Record<MelodicStemId, number>;

const MELODIC_STEMS: readonly MelodicStemId[] = ['pad', 'bells', 'bass', 'lead'];

/** Adaptive score. Stems fade with speed and gloss; flatness morphs rich voices into quantised sines. */
export function createScore(ctx: BaseAudioContext, dest: AudioNode, reverbInput: AudioNode, initialArea: AreaId): Score {
  const out = ctx.createGain();
  out.connect(dest);
  const echo = createEcho(ctx);
  echo.output.connect(out);

  const makeStem = (stem: StemId): StemNodes => {
    const level = ctx.createGain();
    const rich = ctx.createGain();
    const flat = ctx.createGain();
    level.gain.value = 0;
    flat.gain.value = 0;
    rich.connect(level);
    flat.connect(level);
    level.connect(out);
    const send = ctx.createGain();
    send.gain.value = REVERB_SEND[stem];
    level.connect(send).connect(reverbInput);
    return { rich, flat, level };
  };
  const stems: Record<StemId, StemNodes> = {
    pad: makeStem('pad'),
    bells: makeStem('bells'),
    beat: makeStem('beat'),
    bass: makeStem('bass'),
    lead: makeStem('lead'),
  };
  stems.bells.rich.connect(echo.input);

  const arrangements = new Map<AreaId, Arrangement>();
  const arrangementFor = (area: AreaId): Arrangement => {
    const cached = arrangements.get(area);
    if (cached) return cached;
    const made = generateArrangement(AREA_MUSIC[area]);
    arrangements.set(area, made);
    return made;
  };

  let area: AreaId = initialArea;
  let gloss = 0;
  let flatness = 0;
  let targets = stemGains({ speed: 0, gloss: 0 });
  let fadeTimer: ReturnType<typeof setTimeout> | null = null;

  const applyMix = (now: number): void => {
    const fade = flatCrossfade(flatness);
    for (const stem of STEM_IDS) {
      const nodes = stems[stem];
      glideParam(nodes.level.gain, targets[stem], now, SCORE_TIMING.mixTimeConstant);
      glideParam(nodes.rich.gain, fade.rich, now, SCORE_TIMING.mixTimeConstant);
      glideParam(nodes.flat.gain, fade.flat, now, SCORE_TIMING.mixTimeConstant);
    }
  };

  const audible = (stem: StemId): { rich: boolean; flat: boolean } => {
    const fade = flatCrossfade(flatness);
    const on = targets[stem] > SCORE_TIMING.audibleThreshold;
    return { rich: on && fade.rich > SCORE_TIMING.audibleThreshold, flat: on && fade.flat > SCORE_TIMING.audibleThreshold };
  };

  const playStep = (step: number, time: number): void => {
    const music = AREA_MUSIC[area];
    const arrangement = arrangementFor(area);
    const barIndex = Math.floor(step / STEPS_PER_BAR) % arrangement.bars.length;
    const s = step % STEPS_PER_BAR;
    const bar = arrangement.bars[barIndex];
    const flatBar = arrangement.flatBars[barIndex];
    if (!bar || !flatBar) return;
    const base = { ctx, time: time + swingOffset(s, music.bpm, music.swing), stepSeconds: stepSeconds(music.bpm), music, gloss };
    for (const stem of MELODIC_STEMS) {
      const on = audible(stem);
      if (on.rich) {
        const p: PlayContext = { ...base, dest: stems[stem].rich };
        for (const note of bar.notes[stem]) if (note.step === s) MELODIC_PLAYERS[stem](note, p);
      }
      if (on.flat) {
        // Flat mode drops the swing too: everything lands squarely on the grid.
        const p: PlayContext = { ...base, time, dest: stems[stem].flat };
        for (const note of flatBar.notes[stem]) if (note.step === s) playFlatNote(note, FLAT_STEM_GAIN[stem], p);
      }
    }
    const beat = audible('beat');
    if (beat.rich) {
      const p: PlayContext = { ...base, dest: stems.beat.rich };
      for (const hit of bar.drums) if (hit.step === s) playDrum(hit.drum, hit.velocity, p);
    }
    if (beat.flat) {
      const p: PlayContext = { ...base, time, dest: stems.beat.flat };
      for (const hit of flatBar.drums) if (hit.step === s) playFlatKick(hit.velocity, p);
    }
  };

  const scheduler: StepScheduler = createStepScheduler({
    now: () => ctx.currentTime,
    stepDuration: () => stepSeconds(AREA_MUSIC[area].bpm),
    onStep: playStep,
  });

  return {
    start() {
      out.gain.value = 1;
      applyMix(ctx.currentTime);
      scheduler.start(ctx.currentTime + SCORE_TIMING.startDelay);
    },
    stop() {
      scheduler.stop();
    },
    get area() {
      return area;
    },
    setArea(next) {
      if (next === area) return;
      if (!scheduler.running) {
        area = next;
        return;
      }
      const fade = SCORE_TIMING.areaFadeSeconds;
      glideParam(out.gain, 0, ctx.currentTime, fade / 4);
      if (fadeTimer !== null) clearTimeout(fadeTimer);
      fadeTimer = setTimeout(() => {
        fadeTimer = null;
        area = next;
        scheduler.start(ctx.currentTime + SCORE_TIMING.startDelay);
        glideParam(out.gain, 1, ctx.currentTime, fade / 4);
      }, fade * 1000);
    },
    setMix(input) {
      gloss = Math.min(1, Math.max(0, input.gloss));
      targets = stemGains(input);
      applyMix(ctx.currentTime);
    },
    setFlatness(value) {
      flatness = Math.min(1, Math.max(0, value));
      applyMix(ctx.currentTime);
    },
    scheduleRange(from, to) {
      applyMix(from);
      const duration = stepSeconds(AREA_MUSIC[area].bpm);
      for (let step = 0, time = from; time < to; step++, time += duration) playStep(step, time);
    },
    dispose() {
      scheduler.stop();
      if (fadeTimer !== null) clearTimeout(fadeTimer);
      out.disconnect();
    },
  };
}
