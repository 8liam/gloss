import {
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  MathUtils,
  PMREMGenerator,
  Scene,
  Vector3,
  type CubeRenderTarget,
  type Texture,
  type WebGPURenderer,
} from 'three/webgpu';
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';
import { cameraPosition, mix, normalize, positionWorld, uniform, vec4 } from 'three/tsl';
import { asVec4 } from '../tsl/tsl-types';
import type { SkyPresetId } from '../../contracts';
import type { ResolvedQuality } from '../quality/quality';
import { createClouds, type Clouds } from './clouds';
import { SKY_CONFIG, SKY_PRESETS, type SkyPreset } from './sky.config';

export interface Sky {
  readonly sun: DirectionalLight;
  /** Prefiltered sky environment. The texture object is stable across preset changes. */
  readonly environment: Texture;
  /** Unit vector toward the sun, world space. */
  readonly sunDirection: Vector3;
  preset(): SkyPreset;
  setPreset(id: SkyPresetId): void;
  setQuality(quality: ResolvedQuality): void;
  /** Keep the sky dome, clouds and shadow frustum centred on the camera. */
  update(cameraPosition: Vector3): void;
  dispose(): void;
}

export function sunDirectionFor(preset: SkyPreset): Vector3 {
  const elevation = MathUtils.degToRad(preset.sunElevation);
  const azimuth = MathUtils.degToRad(preset.sunAzimuth);
  return new Vector3(-Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), -Math.cos(azimuth) * Math.cos(elevation)).normalize();
}

function createSkyUniforms() {
  return {
    gain: uniform(1),
    zenith: uniform(new Color(0xffffff)),
    horizon: uniform(new Color(0xffffff)),
    gradientMix: uniform(0),
    gradientGain: uniform(1),
  };
}
type SkyUniforms = ReturnType<typeof createSkyUniforms>;

/**
 * SkyMesh with its radiance scaled by a gain and blended toward an art-directed
 * zenith-to-horizon gradient. The sun disc survives the blend because it is far
 * brighter than the gradient.
 */
function gradedSkyMesh(u: SkyUniforms): SkyMesh {
  const sky = new SkyMesh();
  const base = sky.material.colorNode;
  if (!base) return sky;
  const physical = asVec4(base).rgb.mul(u.gain);
  const up = normalize(positionWorld.sub(cameraPosition)).y.max(0).pow(SKY_CONFIG.gradientExponent);
  const gradient = mix(u.horizon, u.zenith, up).mul(u.gradientGain);
  sky.material.colorNode = vec4(mix(physical, gradient, u.gradientMix), 1);
  return sky;
}

/** Physical sky (SkyMesh), sun, hemisphere fill, PMREM environment, fog and clouds. */
export function createSky(renderer: WebGPURenderer, scene: Scene, quality: ResolvedQuality): Sky {
  const skyUniforms = createSkyUniforms();
  const skyMesh = gradedSkyMesh(skyUniforms);
  skyMesh.scale.setScalar(SKY_CONFIG.domeScale);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  const sun = new DirectionalLight(0xffffff, 3);
  sun.shadow.bias = SKY_CONFIG.shadowBias;
  sun.shadow.normalBias = SKY_CONFIG.shadowNormalBias;
  const cam = sun.shadow.camera;
  cam.left = -SKY_CONFIG.shadowExtent;
  cam.right = SKY_CONFIG.shadowExtent;
  cam.top = SKY_CONFIG.shadowExtent;
  cam.bottom = -SKY_CONFIG.shadowExtent;
  cam.near = 1;
  cam.far = SKY_CONFIG.shadowDistance * 2;
  scene.add(sun, sun.target);

  const hemi = new HemisphereLight(0xffffff, 0xffffff, 1);
  scene.add(hemi);

  // Environment: the sky alone, prefiltered. Glass and chrome need this to read as glossy.
  const envScene = new Scene();
  const envSky = gradedSkyMesh(skyUniforms);
  envSky.scale.setScalar(SKY_CONFIG.domeScale);
  envScene.add(envSky);
  const pmrem = new PMREMGenerator(renderer);
  let envTarget: CubeRenderTarget | null = null;

  let clouds: Clouds | null = null;
  let currentId: SkyPresetId = 'noon-bay';
  let current: SkyPreset = SKY_PRESETS[currentId];
  const sunDirection = sunDirectionFor(current);

  const buildClouds = (q: ResolvedQuality): void => {
    clouds?.dispose();
    clouds = createClouds(q.cloudMode, q.cloudSteps);
    clouds.setPreset(current);
    clouds.setSunDirection(sunDirection);
    scene.add(clouds.object);
  };

  const applyShadows = (q: ResolvedQuality): void => {
    sun.castShadow = q.shadows;
    sun.shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  };

  const apply = (): void => {
    sunDirection.copy(sunDirectionFor(current));
    skyUniforms.gain.value = current.skyGain;
    skyUniforms.zenith.value.set(current.skyZenith);
    skyUniforms.horizon.value.set(current.skyHorizon);
    skyUniforms.gradientMix.value = current.skyGradientMix;
    skyUniforms.gradientGain.value = current.skyGradientGain;
    for (const s of [skyMesh, envSky]) {
      s.turbidity.value = current.turbidity;
      s.rayleigh.value = current.rayleigh;
      s.mieCoefficient.value = current.mieCoefficient;
      s.mieDirectionalG.value = current.mieDirectionalG;
      s.sunPosition.value.copy(sunDirection);
      s.cloudCoverage.value = current.cirrusCoverage;
      s.cloudDensity.value = current.cirrusDensity;
    }
    envSky.showSunDisc.value = false;
    sun.color.set(current.sunColor);
    sun.intensity = current.sunIntensity;
    hemi.color.set(current.hemiSkyColor);
    hemi.groundColor.set(current.hemiGroundColor);
    hemi.intensity = current.hemiIntensity;
    scene.fog = new FogExp2(new Color(current.fogColor), current.fogDensity);
    renderer.toneMappingExposure = current.exposure;
    clouds?.setPreset(current);
    clouds?.setSunDirection(sunDirection);

    // Reuse the target so materials sampling the environment keep a valid texture.
    envTarget = pmrem.fromScene(envScene, SKY_CONFIG.pmremSigma, undefined, undefined, { renderTarget: envTarget });
    scene.environment = envTarget.texture;
    scene.environmentIntensity = current.envIntensity;
  };

  applyShadows(quality);
  buildClouds(quality);
  apply();
  const environment = scene.environment;
  if (!environment) throw new Error('sky environment failed to build');

  return {
    sun,
    environment,
    sunDirection,
    preset: () => current,
    setPreset(id) {
      if (id === currentId) return;
      currentId = id;
      current = SKY_PRESETS[id];
      apply();
    },
    setQuality(q) {
      applyShadows(q);
      buildClouds(q);
    },
    update(cameraPosition) {
      skyMesh.position.copy(cameraPosition);
      if (clouds) clouds.object.position.set(cameraPosition.x, 0, cameraPosition.z);
      sun.target.position.copy(cameraPosition);
      sun.position.copy(cameraPosition).addScaledVector(sunDirection, SKY_CONFIG.shadowDistance);
    },
    dispose() {
      clouds?.dispose();
      envTarget?.dispose();
      pmrem.dispose();
      skyMesh.geometry.dispose();
      skyMesh.material.dispose();
      envSky.geometry.dispose();
      envSky.material.dispose();
      scene.remove(skyMesh, sun, sun.target, hemi);
    },
  };
}
