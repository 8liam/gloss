import type { AreaId } from '../ids/ids.config';
import type { Vec3Tuple } from '../level/level.types';

/**
 * Read-only view of the simulation after a tick. The renderer, audio and
 * HUD read this; none of them touch the PlayerController directly.
 * Positions are Source units. Renderers interpolate prev -> curr by alpha.
 */
export interface PlayerSnapshot {
  prevPosition: Vec3Tuple;
  position: Vec3Tuple;
  prevEyeHeight: number;
  eyeHeight: number;
  velocity: Vec3Tuple;
  /** Horizontal speed in u/s. */
  speed: number;
  yaw: number;
  pitch: number;
  onGround: boolean;
  surfing: boolean;
  ducked: boolean;
  onLadder: boolean;
  /** Render-only landing dip from the library, in units. */
  landPunch: number;
}

export interface FlattenerSnapshot {
  id: string;
  position: Vec3Tuple;
  hunting: boolean;
}

export interface SimSnapshot {
  tick: number;
  area: AreaId;
  player: PlayerSnapshot;
  /** 0..1. */
  glossMeter: number;
  /** 0 = clean, 1 = screen edges flat, 2 = sent back (resets to 0 after respawn). */
  strikes: 0 | 1 | 2;
  flatteners: FlattenerSnapshot[];
  /** Area restoration, 0..100. */
  restoredPercent: number;
  carryingOrb: string | null;
  /** Running route timer in seconds, or null when no route is active. */
  routeTimer: { routeId: string; seconds: number } | null;
}

/** Interpolation factor between the last two ticks, 0..1. */
export type RenderAlpha = number;
