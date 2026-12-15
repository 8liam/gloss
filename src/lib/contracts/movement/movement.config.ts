import { DEFAULT_SETTINGS, type Settings } from '@unsurf/cs-movement';

/**
 * Player physics for GLOSS. Players cannot change any of this; the settings
 * screen shows these values as locked rows.
 */

/** Fixed simulation rate. Rendering interpolates between ticks. */
export const PHYSICS_TICK_HZ = 64;
export const PHYSICS_DT = 1 / PHYSICS_TICK_HZ;
/** Most ticks simulated per rendered frame before the accumulator drops time. */
export const MAX_TICKS_PER_FRAME = 8;

/**
 * Bhop speed clamp (sv_enablebunnyhopping 0). Off, because this game is
 * about speed. Flip to true to cap takeoff speed at 1.1x run speed.
 */
export const BHOP_SPEED_CLAMP = false;

/**
 * Ground-speed ceiling ("nopre"). When true, landing above run speed is
 * clamped on the ground, which stops autobhop chains from stacking speed.
 * Confirmed by the movement envelope test (docs/research/movement.md).
 */
export const NO_PRESTRAFE = false;

export const AUTOBHOP = true;

/** Locked physics values. Built on the library defaults, overriding only what GLOSS decides. */
export const MOVEMENT_SETTINGS: Readonly<Settings> = Object.freeze({
  ...structuredClone(DEFAULT_SETTINGS),
  tickRate: PHYSICS_TICK_HZ,
  autobhop: AUTOBHOP,
  bhopSpeedClamp: BHOP_SPEED_CLAMP,
  noPrestrafe: NO_PRESTRAFE,
  viewPunch: true,
  showSpeed: false,
  showFps: false,
  showDebug: false,
});

/** A fresh mutable copy for one PlayerController. The library reads settings every tick. */
export function createMovementSettings(): Settings {
  return structuredClone(MOVEMENT_SETTINGS);
}

/** Rows the settings screen renders as locked. Labels are UI copy. */
export const LOCKED_PHYSICS_ROWS = [
  { key: 'tickRate', label: 'Physics tick (Hz)' },
  { key: 'autobhop', label: 'Auto bunnyhop' },
  { key: 'bhopSpeedClamp', label: 'Bhop speed clamp' },
  { key: 'noPrestrafe', label: 'Ground speed ceiling' },
  { key: 'airAccelerate', label: 'Air accelerate' },
  { key: 'runSpeed', label: 'Run speed (u/s)' },
  { key: 'walkSpeed', label: 'Walk speed (u/s)' },
  { key: 'crouchSpeed', label: 'Crouch speed (u/s)' },
] as const satisfies readonly { key: keyof Settings; label: string }[];
