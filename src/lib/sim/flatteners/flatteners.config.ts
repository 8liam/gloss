/** Flattener tuning. Distances in units, times in seconds. */
export const FLATTENER = {
  /** Patrol speed as a share of the entity's hunting speed. */
  patrolSpeedFactor: 0.5,
  /** Hunting stops past aggroRadius times this. */
  loseRadiusFactor: 1.5,
  /** Half size of the box a Flattener sees and moves with (units). */
  hullHalfExtent: 8,
  /** Hunting stops after the player has been out of sight this long (seconds). */
  loseSightTime: 1,
  /** A returning Flattener that moves less than this in a tick is stuck and snaps back to its patrol line (units). */
  stuckDistance: 0.5,
  /** Flattener centre to player hull centre distance that counts as a touch. */
  touchRadius: 40,
  /** After a strike, further touches are ignored this long. */
  touchCooldown: 1,
  /** Strike 1 fades after this long; a touch inside it is strike 2. */
  strikeDecay: 6,
  /** After a strike-2 respawn, snapshots show strikes: 2 this long, then 0. */
  sentBackDisplay: 0.5,
} as const;
