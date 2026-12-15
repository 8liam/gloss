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
  /** See DriverOptions.allowDirectEnter. Fixture tests only. */
  readonly allowDirectEnter?: boolean;
}

export interface DriverOptions {
  /**
   * Enter an area directly, with a warning, when the current level has no
   * area-exit trigger to it. Fixture tests only: real runs must walk out.
   */
  readonly allowDirectEnter?: boolean;
}

export interface LegReport {
  readonly area: AreaId;
  readonly legId: string;
  readonly seconds: number;
  /** Respawns (kill or water triggers, flatteners) while driving the leg. */
  readonly respawns: number;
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
  /** Fallbacks taken (direct area entry, fixture runs only) and Dash ghosts that could not be generated. */
  readonly warnings: readonly string[];
  readonly totalSeconds: number;
}
