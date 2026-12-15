import { RUN_SPEED } from '@unsurf/cs-movement';

/** Upward speed (u/s) that marks a ground-to-air transition as a jump, not a walk-off. */
export const JUMP_DETECT_MIN_UP_SPEED = 150;

/** A landing is clean when horizontal speed was at least this (u/s)... */
export const CLEAN_LANDING_MIN_SPEED = RUN_SPEED;
/** ...and the landing tick kept at least this share of it. */
export const CLEAN_LANDING_MIN_KEPT = 0.9;

/** A jump within this many ground ticks of landing extends the bhop chain. */
export const BHOP_CHAIN_MAX_GROUND_TICKS = 3;

/** Surf ends after this many ticks without a surf contact, so one-tick gaps don't spam events. */
export const SURF_END_GRACE_TICKS = 6;

/** Centre of the standing hull above the origin (feet), for touch checks. */
export const PLAYER_CENTRE_HEIGHT = 36;

/** Downward probe for the surf plane under the hull, in units. */
export const SURF_PROBE_DISTANCE = 4;
