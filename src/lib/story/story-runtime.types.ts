import type { Objective } from '../contracts';
import type { StoryData } from './story-data';

export interface StoryRuntimeOptions {
  /** Seed for ambient and Pip line picks. Same seed and call order give the same lines. */
  seed?: number;
  /** Story data to run. Defaults to the parsed built-in data. */
  data?: StoryData;
  /**
   * When true, the runtime emits `dialogue/ended` right after a dialogue's
   * lines. Leave false when a dialogue box paces the lines and emits it.
   */
  autoEndDialogue?: boolean;
}

export interface ActiveObjective {
  questId: string;
  objectiveIndex: number;
  objective: Objective;
}
