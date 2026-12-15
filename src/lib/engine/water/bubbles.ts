import { AdditiveBlending, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, MeshBasicNodeMaterial, type Object3D } from 'three/webgpu';
import {
  cameraPosition,
  dot,
  float,
  fract,
  instancedBufferAttribute,
  normalWorld,
  normalize,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  time,
  vec3,
  vec4,
} from 'three/tsl';
import { rgb } from '../materials/material-factory';
import { BUBBLE_CONFIG as B } from './water.config';
import type { WaterBody } from './water';

export interface Bubbles {
  readonly object: Object3D;
  dispose(): void;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Rising bubbles, fully animated on the GPU. Each instance stores its column
 * (x, z), the surface height, and a phase/radius pair; the vertex stage loops
 * it from spawnDepth below the surface to a pop just above it.
 */
export function createBubbles(bodies: readonly WaterBody[], count: number): Bubbles {
  const rand = mulberry32(B.seed);
  const totalArea = bodies.reduce((a, b) => a + b.size[0] * b.size[1], 0);
  const column = new Float32Array(count * 4);
  const shape = new Float32Array(count * 2);
  let i = 0;
  for (const body of bodies) {
    const share = Math.round((count * body.size[0] * body.size[1]) / Math.max(totalArea, 1e-6));
    for (let k = 0; k < share && i < count; k++, i++) {
      column[i * 4] = body.center.x + (rand() - 0.5) * body.size[0] * 0.95;
      column[i * 4 + 1] = body.center.y;
      column[i * 4 + 2] = body.center.z + (rand() - 0.5) * body.size[1] * 0.95;
      column[i * 4 + 3] = rand();
      shape[i * 2] = B.minRadius + rand() * (B.maxRadius - B.minRadius);
      shape[i * 2 + 1] = 0.6 + rand() * 0.8;
    }
  }
  const used = i;
  const columnAttr = instancedBufferAttribute<'vec4'>(new InstancedBufferAttribute(column, 4), 'vec4');
  const shapeAttr = instancedBufferAttribute<'vec2'>(new InstancedBufferAttribute(shape, 2), 'vec2');

  const travel = B.spawnDepth + B.overshoot;
  const life = fract(columnAttr.w.add(time.mul(B.riseSpeed).mul(shapeAttr.y).div(travel)));
  const y = columnAttr.y.sub(B.spawnDepth).add(life.mul(travel));
  const pop = float(1).sub(smoothstep(0.88, 1, life)).mul(smoothstep(0, 0.05, life));
  const wobble = sin(time.mul(3).add(columnAttr.w.mul(40))).mul(B.wobble);
  const center = vec3(columnAttr.x.add(wobble), y, columnAttr.z.add(wobble.mul(0.6)));

  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
  material.positionNode = positionLocal.mul(shapeAttr.x.mul(pop)).add(center);
  const view = normalize(cameraPosition.sub(positionWorld));
  const rim = float(1).sub(dot(normalWorld, view).abs()).pow(B.rimPower).mul(B.rimIntensity);
  material.colorNode = vec4(rgb(B.color).mul(rim.add(0.08)), 1);

  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 2), material, Math.max(1, used));
  mesh.count = used;
  mesh.frustumCulled = false;
  mesh.name = 'water/bubbles';
  return {
    object: mesh,
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      mesh.dispose();
      mesh.removeFromParent();
    },
  };
}
