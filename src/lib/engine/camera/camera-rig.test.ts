import { describe, expect, it } from 'vitest';
import { MathUtils, PerspectiveCamera } from 'three/webgpu';
import { toMetres, type PlayerSnapshot } from '../../contracts';
import { CameraRig } from './camera-rig';

const player: PlayerSnapshot = {
  prevPosition: [0, 0, 0],
  position: [100, 0, 0],
  prevEyeHeight: 64,
  eyeHeight: 64,
  velocity: [0, 0, 0],
  speed: 0,
  yaw: 10,
  pitch: 5,
  onGround: true,
  surfing: false,
  ducked: false,
  onLadder: false,
  landPunch: 0,
};

describe('CameraRig', () => {
  it('uses the local view for rotation and still interpolates position by alpha', () => {
    const camera = new PerspectiveCamera();
    const rig = new CameraRig(camera);
    rig.update(player, 0.25, 1 / 60, 90, false, { yaw: 42, pitch: -7 });
    expect(camera.position.x).toBeCloseTo(toMetres(25), 6);
    expect(camera.rotation.y).toBeCloseTo(MathUtils.degToRad(42), 6);
    expect(camera.rotation.x).toBeCloseTo(MathUtils.degToRad(-7), 6);
  });

  it('falls back to snapshot angles without a local view', () => {
    const camera = new PerspectiveCamera();
    const rig = new CameraRig(camera);
    rig.update(player, 1, 1 / 60, 90, false);
    expect(camera.rotation.y).toBeCloseTo(MathUtils.degToRad(10), 6);
    expect(camera.rotation.x).toBeCloseTo(MathUtils.degToRad(5), 6);
  });
});
