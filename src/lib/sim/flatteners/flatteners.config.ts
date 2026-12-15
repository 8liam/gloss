/** Flattener tuning. Distances in units, times in seconds. */
export const FLATTENER = {
  /** Patrol speed as a share of the entity's hunting speed. */
  patrolSpeedFactor: 0.5,
  /** Hunting stops past aggroRadius times this. */
  loseRadiusFactor: 1.5,
  /** Flattener centre to player hull centre distance that counts as a touch. */
  touchRadius: 40,
  /** After a strike, further touches are ignored this long. */
  touchCooldown: 1,
  /** Strike 1 fades after this long; a touch inside it is strike 2. */
  strikeDecay: 6,
  /** After a strike-2 respawn, snapshots show strikes: 2 this long, then 0. */
  sentBackDisplay: 0.5,
} as const;
