/** Autopilot tuning. Distances in units, angles in degrees, times in ticks unless named. */
export const AUTOPILOT = {
  /** Steer toward the route point this far ahead of the closest point. */
  lookahead: 160,
  /** Extra lookahead per u/s of horizontal speed. */
  lookaheadPerSpeed: 0.15,
  /** Closer than this horizontally (e.g. a target straight up a ladder) the view keeps its last yaw. */
  minSteerDistance: 32,
  /** Progress is searched this many segments behind and ahead of the current one. */
  searchBack: 1,
  searchAhead: 3,
  /** A hint fires when progress reaches its spline point minus this lead. */
  hintLead: 0,
  /** Ticks a 'duck' hint holds duck. */
  duckTicks: 32,
  /** Ticks a 'crouch-jump' hint holds duck after the jump. */
  crouchJumpTicks: 40,
  /** Ticks a 'jump' hint holds jump (after a release, so it is a fresh press). */
  jumpTicks: 2,
  /** On the ground, run without jumping until this horizontal speed: hopping from a standstill builds nothing. */
  bhopMinSpeed: 230,
  /** Below this horizontal speed the air steer holds forward instead of strafing. */
  strafeMinSpeed: 120,
  /** Heading error inside which the strafe side keeps its last value (zig-zag). */
  strafeDeadband: 6,
  /** Pitch held while on a ladder: level, so forward into the wall climbs. */
  ladderPitch: 0,
  /** The climb is done once the lookahead point is within this of the ladder top (units, below it). */
  ladderTopMargin: 16,
  /** After the climb is done, the ladder is ignored this many ticks so the pilot doesn't grab it again. */
  ladderRegrabTicks: 32,
  /** Default run limit for runAutopilot. */
  defaultMaxSeconds: 120,
} as const;
