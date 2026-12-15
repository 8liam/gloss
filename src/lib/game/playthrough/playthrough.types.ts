import type { AreaId, EndingId, EventBus, Walkthrough } from '../../contracts';
import type { LevelSource, SaveSink } from '../game.types';

/** The ending a playthrough aims for. 'fork' also runs every optional leg. */
export type PlaythroughTarget = EndingId;

export type WalkthroughSource = (area: AreaId) => Walkthrough | undefined;

export interface PlaythroughOptions {
  readonly target: PlaythroughTarget;
  /** Defaults to the level registry. */
  readonly levels?: LevelSource;
  /** Defaults to the level registry. */
  readonly walkthroughs?: WalkthroughSource;
  readonly sink?: SaveSink;
  /** Defaults to a bus that rethrows listener errors. */
  readonly bus?: EventBus;
}

export interface LegReport {
  readonly area: AreaId;
  readonly legId: string;
  readonly seconds: number;
  /** Then-steps that had nothing to do (an NPC with nothing to say, a choice already made). */
  readonly skipped: readonly string[];
}

export interface AreaReport {
  readonly area: AreaId;
  /** Simulated seconds spent in the area over every visit. */
  seconds: number;
  visits: number;
}

export interface PlaythroughReport {
  readonly target: PlaythroughTarget;
  readonly ending: EndingId | null;
  readonly areas: readonly AreaReport[];
  readonly legs: readonly LegReport[];
  /** Quest ids in completion order. */
  readonly questsCompleted: readonly string[];
  /** Fallbacks taken, such as entering an area directly because its level has no exit trigger. */
  readonly warnings: readonly string[];
  readonly totalSeconds: number;
}
