/** Dash's ghost: the autopilot's line on the route, played back slower so a clean run can beat it. */
export const DASH_GHOST = {
  /** Playback length multiplier. 1.1 = Dash takes 10% longer than the autopilot. */
  timeScale: 1.1,
  /** The scratch autopilot run may take this many times the route's par before giving up. */
  maxParMultiple: 3,
  /** Floor for that limit, seconds. */
  minMaxSeconds: 30,
} as const;
