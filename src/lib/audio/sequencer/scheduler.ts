import { SCHEDULER_INTERVAL_MS, SCHEDULER_LOOKAHEAD_S } from './sequencer.config';
import { collectDueSteps } from './timing';

export interface StepScheduler {
  start(atTime: number): void;
  stop(): void;
  readonly running: boolean;
}

export interface SchedulerOptions {
  /** Audio clock, seconds. */
  readonly now: () => number;
  /** Seconds per step; read every tick so tempo changes apply at once. */
  readonly stepDuration: () => number;
  readonly onStep: (step: number, time: number) => void;
}

/**
 * Lookahead step sequencer: a coarse JS timer wakes every
 * SCHEDULER_INTERVAL_MS and books every step that starts inside the next
 * SCHEDULER_LOOKAHEAD_S on the sample-accurate audio clock.
 */
export function createStepScheduler(options: SchedulerOptions): StepScheduler {
  let timer: ReturnType<typeof setInterval> | null = null;
  let nextStep = 0;
  let nextTime = 0;
  const tick = (): void => {
    const now = options.now();
    const duration = options.stepDuration();
    // After a throttled tab wakes up, skip steps already in the past instead of firing them all at once.
    while (nextTime < now - duration) {
      nextStep += 1;
      nextTime += duration;
    }
    const result = collectDueSteps(nextStep, nextTime, now, SCHEDULER_LOOKAHEAD_S, duration);
    for (const { step, time } of result.due) options.onStep(step, time);
    nextStep = result.nextStep;
    nextTime = result.nextTime;
  };
  return {
    start(atTime) {
      if (timer !== null) clearInterval(timer);
      nextStep = 0;
      nextTime = atTime;
      tick();
      timer = setInterval(tick, SCHEDULER_INTERVAL_MS);
    },
    stop() {
      if (timer !== null) clearInterval(timer);
      timer = null;
    },
    get running() {
      return timer !== null;
    },
  };
}
