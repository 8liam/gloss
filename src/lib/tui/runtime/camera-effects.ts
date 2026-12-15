import type { SimSnapshot } from '../../contracts';
import { smoothstep } from '../render/color';
import { MOTION_CONFIG } from '../render/render.config';
import type { CameraPose, SceneSprite } from '../render/render.types';

/** Smoothed FOV kick and speed factor, as the browser's camera rig does. */
export class CameraEffects {
  fovKick = 0;
  speedFactor = 0;

  update(speed: number, seconds: number, motion: boolean): void {
    const K = MOTION_CONFIG.fovKick;
    const S = MOTION_CONFIG.speedFactor;
    const kickTarget = motion ? smoothstep(K.minSpeed, K.maxSpeed, speed) * K.maxDegrees : 0;
    const speedTarget = smoothstep(S.minSpeed, S.maxSpeed, speed);
    const blend = 1 - Math.exp(-K.response * seconds);
    this.fovKick += (kickTarget - this.fovKick) * blend;
    this.speedFactor += (speedTarget - this.speedFactor) * blend;
  }

  reset(): void {
    this.fovKick = 0;
    this.speedFactor = 0;
  }
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The eye for a snapshot at interpolation `alpha`, looking along the live view angles. */
export function cameraPose(snap: SimSnapshot, alpha: number, yaw: number, pitch: number, fov: number, motion: boolean): CameraPose {
  const p = snap.player;
  const eye = lerp(p.prevEyeHeight, p.eyeHeight, alpha) + (motion ? p.landPunch : 0);
  return {
    x: lerp(p.prevPosition[0], p.position[0], alpha),
    y: lerp(p.prevPosition[1], p.position[1], alpha) + eye,
    z: lerp(p.prevPosition[2], p.position[2], alpha),
    yaw,
    pitch,
    fov,
  };
}

/** Moving sprites from a snapshot: Flatteners and ghosts, interpolated. */
export function movingSprites(snap: SimSnapshot, alpha: number): SceneSprite[] {
  const at = (m: { prevPosition: readonly number[]; position: readonly number[] }, i: number): number =>
    lerp(m.prevPosition[i] ?? 0, m.position[i] ?? 0, alpha);
  return [
    ...snap.flatteners.map((f) => ({ id: f.id, kind: 'flattener' as const, x: at(f, 0), y: at(f, 1), z: at(f, 2), alert: f.hunting })),
    ...snap.ghosts.map((g) => ({ id: g.id, kind: 'ghost' as const, x: at(g, 0), y: at(g, 1), z: at(g, 2) })),
  ];
}
