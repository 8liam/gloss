import { MathUtils, type PerspectiveCamera } from 'three/webgpu';
import { toMetres, type PlayerSnapshot } from '../../contracts';
import type { CameraPose } from '../engine.types';
import { CAMERA_CONFIG as C } from './camera.config';

/** Library view angles in degrees to three's camera: rotation (pitch, yaw, 0) in YXZ order. */
export function applyViewAngles(camera: PerspectiveCamera, yawDeg: number, pitchDeg: number): void {
  camera.rotation.set(MathUtils.degToRad(pitchDeg), MathUtils.degToRad(yawDeg), 0, 'YXZ');
}

const smooth = (current: number, target: number, rate: number, dt: number): number =>
  current + (target - current) * (1 - Math.exp(-rate * dt));

/**
 * First-person camera from the PlayerSnapshot, interpolated by alpha.
 * Adds speed FOV kick and a sprung landing dip; both off when motion effects are.
 */
export class CameraRig {
  private fovKick = 0;
  private dip = 0;
  private dipVelocity = 0;
  private speed = 0;

  constructor(private readonly camera: PerspectiveCamera) {}

  /** 0..1, smoothed. Drives chromatic aberration and speed lines. */
  get speedFactor(): number {
    return this.speed;
  }

  onLanded(fallSpeed: number, motionEffects: boolean): void {
    if (!motionEffects) return;
    const strength = MathUtils.clamp(Math.abs(fallSpeed) / C.landing.fullFallSpeed, 0, 1);
    this.dipVelocity -= strength * C.landing.maxDip * C.landing.stiffness * 0.15;
  }

  update(player: PlayerSnapshot, alpha: number, dt: number, baseFov: number, motionEffects: boolean): void {
    const lerp = (i: 0 | 1 | 2): number => MathUtils.lerp(player.prevPosition[i], player.position[i], alpha);
    const eye = MathUtils.lerp(player.prevEyeHeight, player.eyeHeight, alpha);

    // Spring the landing dip back to rest.
    const accel = -C.landing.stiffness * this.dip - C.landing.damping * this.dipVelocity;
    this.dipVelocity += accel * dt;
    this.dip = MathUtils.clamp(this.dip + this.dipVelocity * dt, -C.landing.maxDip, C.landing.maxDip);
    const punch = motionEffects ? toMetres(player.landPunch) + this.dip : 0;
    if (!motionEffects) {
      this.dip = 0;
      this.dipVelocity = 0;
    }

    this.camera.position.set(toMetres(lerp(0)), toMetres(lerp(1) + eye) + punch, toMetres(lerp(2)));
    applyViewAngles(this.camera, player.yaw, player.pitch);

    const kickT = MathUtils.smoothstep(player.speed, C.fovKick.minSpeed, C.fovKick.maxSpeed);
    this.fovKick = smooth(this.fovKick, motionEffects ? kickT * C.fovKick.maxDegrees : 0, C.fovKick.response, dt);
    const speedT = MathUtils.smoothstep(player.speed, C.speedFactor.minSpeed, C.speedFactor.maxSpeed);
    this.speed = smooth(this.speed, motionEffects ? speedT : 0, C.speedFactor.response, dt);
    this.setFov(baseFov + this.fovKick);
  }

  /** Free pose (debug fly camera, bench path). No motion effects. */
  applyPose(pose: CameraPose, baseFov: number): void {
    this.camera.position.set(...pose.position);
    applyViewAngles(this.camera, pose.yaw, pose.pitch);
    this.fovKick = 0;
    this.speed = 0;
    this.setFov(baseFov);
  }

  /** Settings FOV is horizontal (Source convention); three wants vertical. */
  private setFov(horizontalDeg: number): void {
    const aspect = this.camera.aspect;
    const vertical = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(horizontalDeg) / 2) / aspect));
    if (Math.abs(vertical - this.camera.fov) > 1e-3) {
      this.camera.fov = vertical;
      this.camera.updateProjectionMatrix();
    }
  }
}
