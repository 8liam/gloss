import { AdditiveBlending, InstancedBufferAttribute, InstancedMesh, MeshBasicNodeMaterial, SphereGeometry } from 'three/webgpu';
import { cos, float, fract, instancedBufferAttribute, positionLocal, sin, smoothstep, time, uniform, vec3, vec4 } from 'three/tsl';
import { rgb } from '../materials/material-factory';
import { SPEED_LINES_CONFIG as S } from './camera.config';

export interface SpeedLines {
  readonly mesh: InstancedMesh;
  /** 0..1 speed factor from the camera rig. */
  setFactor(factor: number): void;
  dispose(): void;
}

/** Bubble speed lines: stretched bubbles streaming past the camera, in camera space. Parent to the camera. */
export function createSpeedLines(count: number): SpeedLines {
  let seed = S.seed;
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    data[i * 3] = rand() * Math.PI * 2;
    data[i * 3 + 1] = S.innerRadius + rand() * (S.outerRadius - S.innerRadius);
    data[i * 3 + 2] = rand();
  }
  const attr = instancedBufferAttribute<'vec3'>(new InstancedBufferAttribute(data, 3), 'vec3');
  const factor = uniform(0);
  const visible = smoothstep(S.threshold, 1, factor);
  const travel = fract(attr.z.add(time.mul(S.streamSpeed / S.length).mul(factor.add(0.3))));
  // Camera looks down -Z: bubbles start ahead at -length and stream past to just behind the eye.
  const z = travel.mul(S.length * 1.1).sub(S.length);
  const centre = vec3(cos(attr.x).mul(attr.y), sin(attr.x).mul(attr.y), z);
  const fade = smoothstep(0, 0.2, travel).mul(float(1).sub(smoothstep(0.7, 1, travel)));

  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, fog: false });
  material.positionNode = positionLocal.mul(vec3(S.radius, S.radius, S.radius * S.stretch).mul(visible)).add(centre);
  material.colorNode = vec4(rgb(S.color).mul(visible.mul(fade).mul(0.5)), 1);

  const mesh = new InstancedMesh(new SphereGeometry(1, 8, 6), material, count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.name = 'camera/speed-lines';
  return {
    mesh,
    setFactor(f) {
      factor.value = f;
      mesh.visible = f > S.threshold;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      mesh.dispose();
      mesh.removeFromParent();
    },
  };
}
