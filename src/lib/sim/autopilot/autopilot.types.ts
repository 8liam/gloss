import type { LevelRoute, SimSnapshot, Vec3Tuple } from '../../contracts';

export type RouteHint = LevelRoute['hints'][number];
export type HintAction = RouteHint['action'];

/** What the autopilot reads each tick. GameSim provides all of it. */
export interface AutopilotView {
  readonly snapshot: SimSnapshot;
  /** Surf plane normal when surfing, else null. */
  readonly surfNormal: Vec3Tuple | null;
  /** Facing of the gripped ladder, else null. */
  readonly ladderFacing: Vec3Tuple | null;
  /** Top Y of the gripped ladder, else null. */
  readonly ladderTop: number | null;
}

export interface AutopilotOptions {
  /** Stop after this many simulated seconds. */
  readonly maxSeconds?: number;
}

export interface AutopilotResult {
  readonly finished: boolean;
  /** Route time from route/finished, or the time spent when unfinished. */
  readonly seconds: number;
  /** Highest horizontal speed seen, u/s. */
  readonly maxSpeed: number;
  /** Human-readable trace: hints fired, events, respawns. For debugging an area's line. */
  readonly log: readonly string[];
}
