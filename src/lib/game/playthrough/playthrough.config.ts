import type { GameEventType, WalkthroughStep } from '../../contracts';

/** Playthrough driver tuning. Distances in units, times in seconds. */
export const PLAYTHROUGH = {
  /** A leg fails at once when the player stands further than this (XZ) from its spline's first point. */
  legStartTolerance: 128,
  /** ...and when the player's feet are further than this above or below it. */
  legStartHeightTolerance: 64,
  /** A required leg fails once the player respawns more often than this during it. */
  maxRequiredLegRespawns: 3,
  /** Walking to an area-exit trigger fails after this long. */
  travelSeconds: 30,
  /** A level spline with this prefix plus the target area id is the authored path to that area's exit trigger. */
  exitSplinePrefix: 'exit-',
  /** An interact step walks until the player is this close (XZ) to the entity. */
  approachDistance: 40,
  /** An interact step gives up walking after this long. */
  approachSeconds: 8,
  /** Events kept for a failure report. */
  eventLogSize: 40,
} as const;

/** A choose step's option that lets the playthrough pick the ending. Only valid on the final choice. */
export const FROM_PLAYTHROUGH_OPTION = 'from-playthrough' as const satisfies Extract<WalkthroughStep, { kind: 'choose' }>['option'];

/** Final option a 'fork' playthrough answers with. Fork outranks it when the save qualifies. */
export const FORK_FINAL_OPTION = 'archive';

/** Noisy per-tick events left out of the failure log. */
export const UNLOGGED_EVENTS: ReadonlySet<GameEventType> = new Set<GameEventType>([
  'gloss/changed',
  'player/jumped',
  'player/landed',
  'sound/play',
]);
