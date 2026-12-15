import type { AreaId } from '../ids/ids.config';
import type { Vec3Tuple } from '../level/level.types';

/**
 * Read-only view of the simulation after a tick. The renderer, audio and
 * HUD read this; none of them touch the PlayerController directly.
 * Positions are Source units. Renderers interpolate prev -> curr by alpha.
 */
export interface PlayerSnapshot {
  readonly prevPosition: Vec3Tuple;
  readonly position: Vec3Tuple;
  readonly prevEyeHeight: number;
  readonly eyeHeight: number;
  readonly velocity: Vec3Tuple;
  /** Horizontal speed in u/s. */
  readonly speed: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly onGround: boolean;
  readonly surfing: boolean;
  readonly ducked: boolean;
  readonly onLadder: boolean;
  /** Render-only landing dip from the library, in units. */
  readonly landPunch: number;
}

export interface MovingSnapshot {
  readonly id: string;
  readonly prevPosition: Vec3Tuple;
  readonly position: Vec3Tuple;
}

export interface FlattenerSnapshot extends MovingSnapshot {
  readonly hunting: boolean;
}

export interface GhostSnapshot extends MovingSnapshot {
  readonly routeId: string;
  readonly yaw: number;
}

/**
 * The live gloss field: resolution x resolution cells, row-major over the
 * level's XZ bounds, 0 = flat, 1 = glossy. The renderer uploads the dirty
 * rect each frame and clears it.
 */
export interface GlossFieldView {
  readonly resolution: number;
  readonly boundsMin: readonly [number, number];
  readonly boundsMax: readonly [number, number];
  readonly cells: Readonly<Float32Array>;
  /** Cell-space rect changed since the last clear, or null. */
  readonly dirty: { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number } | null;
  clearDirty(): void;
}

export interface SimSnapshot {
  readonly tick: number;
  readonly area: AreaId;
  readonly paused: boolean;
  readonly player: PlayerSnapshot;
  /** 0..1. */
  readonly glossMeter: number;
  /** 0 = clean, 1 = screen edges flat, 2 = sent back (resets to 0 after respawn). */
  readonly strikes: 0 | 1 | 2;
  readonly flatteners: readonly FlattenerSnapshot[];
  readonly ghosts: readonly GhostSnapshot[];
  readonly glossField: GlossFieldView;
  /** Area restoration, 0..100. */
  readonly restoredPercent: number;
  /** Delivery id of the orb being carried, or null. */
  readonly carryingOrb: string | null;
  /** Running route or delivery timer, or null. */
  readonly timer: { readonly id: string; readonly kind: 'route' | 'delivery'; readonly seconds: number; readonly parSeconds: number } | null;
  /** Entity ids already collected in this area (fish, gadgets, wallpapers, orbs), so the renderer hides them. */
  readonly collected: ReadonlySet<string>;
}

/** Interpolation factor between the last two ticks, 0..1. */
export type RenderAlpha = number;
