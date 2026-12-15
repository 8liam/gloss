import { Color, Group, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Vector3, type Node } from 'three/webgpu';
import {
  cameraFar,
  cameraNear,
  cameraPosition,
  dot,
  float,
  max,
  mix,
  mx_noise_float,
  normalize,
  perspectiveDepthToViewZ,
  positionView,
  positionWorld,
  reflect,
  reflector,
  screenUV,
  smoothstep,
  time,
  uniform,
  vec2,
  vec3,
  vec4,
  viewportDepthTexture,
  viewportTexture,
} from 'three/tsl';
import { toMetres, type Level } from '../../contracts';
import { rgb } from '../materials/material-factory';
import type { CausticVolume, FloatNode, Vec3Node } from '../materials/materials.types';
import type { ResolvedQuality } from '../quality/quality';
import { createBubbles, type Bubbles } from './bubbles';
import { WATER_CONFIG as W } from './water.config';

export interface WaterBody {
  readonly center: Vector3;
  readonly size: readonly [number, number];
}

export interface WaterSystem {
  readonly root: Group;
  readonly volumes: readonly CausticVolume[];
  setSun(direction: Vector3, color: Color): void;
  /** Sky gradient reflected by bodies without a planar reflector. */
  setSkyColors(horizon: Color, zenith: Color): void;
  dispose(): void;
}

/** Wave height field: two drifting noise octaves in world XZ. */
function waveHeight(xz: Node<'vec2'>): FloatNode {
  const t = time.mul(W.waveSpeed);
  const p = xz.mul(W.waveScale);
  const o = W.secondOctave;
  const a = mx_noise_float(vec3(p.x, p.y, t));
  const b = mx_noise_float(vec3(p.x.mul(o.frequency).add(t.mul(o.drift)), p.y.mul(o.frequency), t.mul(o.timeScale))).mul(o.amplitude);
  return a.add(b);
}

function waveNormal(): Vec3Node {
  const e = W.normalEpsilon;
  const xz = vec2(positionWorld.x, positionWorld.z);
  const h = waveHeight(xz);
  const hx = waveHeight(xz.add(vec2(e, 0)));
  const hz = waveHeight(xz.add(vec2(0, e)));
  return normalize(vec3(h.sub(hx).mul(W.waveStrength / e), 1, h.sub(hz).mul(W.waveStrength / e)));
}

function createSunUniforms() {
  return {
    dir: uniform(new Vector3(0, 1, 0)),
    color: uniform(new Color(0xffffff)),
    horizon: uniform(new Color(W.cheapHorizon)),
    zenith: uniform(new Color(W.cheapZenith)),
  };
}
type SunUniforms = ReturnType<typeof createSunUniforms>;

/** Large bodies (open sea) skip the planar reflector: they reflect a sky gradient instead. */
const usesReflector = (quality: ResolvedQuality, body: WaterBody): boolean =>
  quality.reflections && Math.max(body.size[0], body.size[1]) <= W.reflectorMaxSize;

/** Framebuffer copy the refraction samples. */
type BehindTexture = ReturnType<typeof viewportTexture>;

/** `disposables` collects GPU resources the material owns beyond itself (the reflector's render targets). */
function surfaceMaterial(
  quality: ResolvedQuality,
  sun: SunUniforms,
  waterMesh: Mesh,
  body: WaterBody,
  behindTexture: BehindTexture,
  disposables: { dispose(): void }[],
): MeshBasicNodeMaterial {
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true });
  const n = waveNormal();
  const view = normalize(cameraPosition.sub(positionWorld));
  const cosTheta = dot(n, view).max(0);
  const fresnel = float(W.fresnelBase).add(float(1 - W.fresnelBase).mul(float(1).sub(cosTheta).pow(5)));
  const sunDir = sun.dir;
  const spec = max(dot(reflect(sunDir.negate(), n), view), float(0)).pow(W.sunSpecularPower).mul(W.sunSpecularIntensity);
  const specular = vec3(sun.color.r, sun.color.g, sun.color.b).mul(spec);
  const distortion = n.xz;
  const skyReflection = (): Vec3Node => {
    const r = reflect(view.negate(), n);
    return mix(vec3(sun.horizon.r, sun.horizon.g, sun.horizon.b), vec3(sun.zenith.r, sun.zenith.g, sun.zenith.b), r.y.clamp(0, 1).pow(0.5));
  };

  // Cheap path, and large bodies without a reflector: no framebuffer or depth copies, which would
  // otherwise be resized mid-frame when the body is drawn inside another body's reflector pass.
  if (quality.waterMode === 'cheap' || !usesReflector(quality, body)) {
    const bodyColor = mix(rgb(W.shallowColor), rgb(W.deepColor), float(W.cheapDepthMix));
    material.colorNode = vec4(mix(bodyColor, skyReflection(), fresnel.mul(W.cheapReflectivity)).add(specular), W.cheapOpacity);
    return material;
  }

  // Depth-aware refraction, absorption and shoreline foam.
  const refractUv = screenUV.add(distortion.mul(W.refractionStrength));
  const sceneDepth = viewportDepthTexture(refractUv).x;
  const sceneZ = perspectiveDepthToViewZ(sceneDepth, cameraNear, cameraFar);
  const thickness = positionView.z.sub(sceneZ).max(0);
  const rawDepth = viewportDepthTexture(screenUV).x;
  const rawThickness = positionView.z.sub(perspectiveDepthToViewZ(rawDepth, cameraNear, cameraFar)).max(0);
  const behind = behindTexture.sample(refractUv).rgb;
  const absorb = smoothstep(0, W.absorptionDepth, thickness);
  const tint = mix(rgb(W.shallowColor), rgb(W.deepColor), absorb);
  const refracted = mix(behind.mul(tint).mul(W.refractionGain), tint, absorb.mul(W.absorptionOpacity));

  const refl = reflector({ resolutionScale: quality.reflectionScale });
  disposables.push(refl);
  refl.uvNode = refl.uvNode?.add(distortion.mul(W.reflectionDistortion)) ?? null;
  waterMesh.add(refl.target);
  refl.target.rotateX(-Math.PI / 2);
  // Tint the reflection toward the shallows so the lagoon stays turquoise under a blue sky.
  const reflection: Vec3Node = refl.rgb.mul(mix(vec3(1, 1, 1), rgb(W.foamTint), W.reflectionTint));

  const f = W.foam;
  const foamNoise = mx_noise_float(vec3(positionWorld.x, positionWorld.z, time.mul(f.speed)).mul(W.foamNoiseScale)).mul(0.5).add(0.5);
  const foam = float(1).sub(smoothstep(0, W.foamDepth, rawThickness)).mul(foamNoise.mul(f.noiseAmount).add(1 - f.noiseAmount)).clamp(0, 1);
  const surface = mix(refracted, reflection, fresnel).add(specular);
  material.colorNode = vec4(mix(surface, rgb(W.foamColor), foam), 1);
  return material;
}

/** Water entities become surfaces with reflections, refraction, foam, plus rising bubbles and caustic volumes. */
export function createWater(level: Level, quality: ResolvedQuality): WaterSystem {
  const root = new Group();
  root.name = 'water';
  const sun = createSunUniforms();
  const bodies: WaterBody[] = level.entities.flatMap((e) =>
    e.type === 'water'
      ? [{ center: new Vector3(toMetres(e.position[0]), toMetres(e.position[1]), toMetres(e.position[2])), size: [toMetres(e.size[0]), toMetres(e.size[1])] as const }]
      : [],
  );
  const meshes: Mesh[] = [];
  const disposables: { dispose(): void }[] = [];
  // One framebuffer copy per render target. viewportSharedTexture keeps a single texture for
  // every target, so a body drawn inside another body's reflector pass resized it mid-frame and
  // WebGPU rejected the submit ("Destroyed texture used in a submit").
  const behindTexture: BehindTexture = viewportTexture();
  for (const body of bodies) {
    const geometry = new PlaneGeometry(body.size[0], body.size[1], 1, 1);
    geometry.rotateX(-Math.PI / 2);
    const mesh = new Mesh(geometry);
    mesh.material = surfaceMaterial(quality, sun, mesh, body, behindTexture, disposables);
    mesh.position.copy(body.center);
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    mesh.renderOrder = 1;
    mesh.name = 'water/surface';
    root.add(mesh);
    meshes.push(mesh);
  }
  const bubbleBodies = bodies.filter((b) => Math.max(b.size[0], b.size[1]) <= W.bubbleMaxBodySize);
  const bubbles: Bubbles | null = bubbleBodies.length > 0 ? createBubbles(bubbleBodies, quality.bubbleCount) : null;
  if (bubbles) root.add(bubbles.object);

  const volumes: CausticVolume[] = bodies.map((b) => ({
    rect: [b.center.x - b.size[0] / 2, b.center.z - b.size[1] / 2, b.center.x + b.size[0] / 2, b.center.z + b.size[1] / 2],
    surfaceY: b.center.y,
  }));

  return {
    root,
    volumes,
    setSun(direction, color) {
      sun.dir.value.copy(direction);
      sun.color.value.copy(color);
    },
    setSkyColors(horizon, zenith) {
      sun.horizon.value.copy(horizon);
      sun.zenith.value.copy(zenith);
    },
    dispose() {
      for (const m of meshes) {
        m.geometry.dispose();
        const mat: unknown = m.material;
        if (mat instanceof MeshBasicNodeMaterial) mat.dispose();
      }
      disposables.forEach((d) => d.dispose());
      bubbles?.dispose();
      root.removeFromParent();
    },
  };
}
