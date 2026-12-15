import type { GameEventType } from '../../contracts';

/** Playthrough driver tuning. Distances in units, times in seconds. */
export const PLAYTHROUGH = {
  /** A leg fails at once when the player stands further than this (XZ) from its spline's first point. */
  legStartTolerance: 256,
  /** An interact step walks until the player is this close (XZ) to the entity. */
  approachDistance: 40,
  /** An interact step gives up walking after this long. */
  approachSeconds: 8,
  /** Events kept for a failure report. */
  eventLogSize: 40,
} as const;

/** Final option a 'fork' playthrough answers with. Fork outranks it when the save qualifies. */
export const FORK_FINAL_OPTION = 'archive';

/** Noisy per-tick events left out of the failure log. */
export const UNLOGGED_EVENTS: ReadonlySet<GameEventType> = new Set<GameEventType>([
  'gloss/changed',
  'player/jumped',
  'player/landed',
  'sound/play',
]);
