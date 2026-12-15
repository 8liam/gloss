import { SECONDS_PER_MINUTE, STEPS_PER_BEAT } from './sequencer.config';

export function stepSeconds(bpm: number): number {
  return SECONDS_PER_MINUTE / bpm / STEPS_PER_BEAT;
}

/** Swing delays every odd 16th by `swing` of a step. */
export function swingOffset(step: number, bpm: number, swing: number): number {
  return step % 2 === 1 ? swing * stepSeconds(bpm) : 0;
}

/**
 * Steps due inside the lookahead window. `nextTime` is when step
 * `nextStep` starts. Returns the due steps and the new cursor.
 */
export function collectDueSteps(
  nextStep: number,
  nextTime: number,
  now: number,
  lookahead: number,
  stepDuration: number,
): { readonly due: readonly { step: number; time: number }[]; readonly nextStep: number; readonly nextTime: number } {
  const due: { step: number; time: number }[] = [];
  let step = nextStep;
  let time = nextTime;
  while (time < now + lookahead) {
    due.push({ step, time });
    step += 1;
    time += stepDuration;
  }
  return { due, nextStep: step, nextTime: time };
}
