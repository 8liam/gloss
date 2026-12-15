import { MathUtils, Vector3 } from 'three/webgpu';
import type { InputFrame } from '../../contracts';
import type { CameraPose } from '../engine.types';
import { FLY_CAMERA_CONFIG as F } from './debug.config';

/**
 * Debug fly camera. Consumes the same InputFrame as the sim: WASD moves
 * along the view, jump rises, duck sinks, walk slows. Yaw/pitch come from the frame.
 */
export class FlyCamera {
  private readonly position: Vector3;
  private yaw: number;
  private pitch: number;

  constructor(start: CameraPose) {
    this.position = new Vector3(...start.position);
    this.yaw = start.yaw;
    this.pitch = start.pitch;
  }

  reset(pose: CameraPose): void {
    this.position.set(...pose.position);
    this.yaw = pose.yaw;
    this.pitch = pose.pitch;
  }

  update(input: InputFrame, dt: number): CameraPose {
    this.yaw = input.yaw;
    this.pitch = input.pitch;
    const yaw = MathUtils.degToRad(this.yaw);
    const pitch = MathUtils.degToRad(this.pitch);
    // Library convention: forward = (-sin yaw, 0, -cos yaw), right = (cos yaw, 0, -sin yaw).
    const forward = new Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const move = new Vector3();
    if (input.forward) move.add(forward);
    if (input.back) move.sub(forward);
    if (input.right) move.add(right);
    if (input.left) move.sub(right);
    if (input.jump) move.y += 1;
    if (input.duck) move.y -= 1;
    const speed = F.speed * (input.walk ? F.slowMultiplier : 1);
    if (move.lengthSq() > 0) this.position.addScaledVector(move.normalize(), speed * dt);
    return { position: [this.position.x, this.position.y, this.position.z], yaw: this.yaw, pitch: this.pitch };
  }
}
