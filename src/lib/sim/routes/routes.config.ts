/** Route gates are upright cylinders. A route starts inside this radius of spline point 0 (units). */
export const ROUTE_START_RADIUS = 96;
/** A route finishes inside this radius of its last spline point (units). */
export const ROUTE_FINISH_RADIUS = 128;
/** Gate cylinders reach this far above and below their point (units). */
export const ROUTE_GATE_HALF_HEIGHT = 128;
/**
 * Re-entering the start gate restarts the run only after the player got this
 * far from it (units). A run can only finish after this too, so loop routes
 * don't finish on the first tick and routes shorter than this never finish.
 */
export const ROUTE_RESTART_DISTANCE = 384;

/** Route kinds the tracker times from gates. Deliveries are timed by their orb instead. */
export const TIMED_ROUTE_KINDS = ['speedrun', 'time-trial', 'fast-line'] as const satisfies readonly LevelRoute['kind'][];

import { PHYSICS_TICK_HZ, type LevelRoute } from '../../contracts';

/** Ghost codec: positions stored in 1/GHOST_POSITION_SCALE units, yaw in 1/GHOST_YAW_SCALE degrees. */
export const GHOST_POSITION_SCALE = 8;
export const GHOST_YAW_SCALE = 16;
export const GHOST_FORMAT_PREFIX = 'g1';
export const GHOST_FIELD_SEPARATOR = ':';
/** Longest ghost kept, in ticks (10 minutes at 64 Hz). Longer runs stop recording. */
export const GHOST_MAX_TICKS = PHYSICS_TICK_HZ * 600;
/** Ghost frame layout: x, y, z, yaw. */
export const GHOST_FRAME_STRIDE = 4;
