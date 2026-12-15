import { Color, RenderPipeline, Vector2, Vector3, type Node, type PerspectiveCamera, type Scene, type WebGPURenderer } from 'three/webgpu';
import {
  distance,
  exp,
  float,
  int,
  mix,
  mrt,
  normalView,
  output,
  packNormalToRGB,
  pass,
  renderOutput,
  sample,
  saturation,
  screenUV,
  select,
  smoothstep,
  uniform,
  unpackRGBToNormal,
  vec2,
  vec3,
  vec4,
  velocity,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { smaa } from 'three/addons/tsl/display/SMAANode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { lensflare } from 'three/addons/tsl/display/LensflareNode.js';
import { chromaticAberration } from 'three/addons/tsl/display/ChromaticAberrationNode.js';
import { radialBlur } from 'three/addons/tsl/display/radialBlur.js';
import { needsRebuild, type ResolvedQuality } from '../quality/quality';
import type { SkyPreset } from '../sky/sky.config';
import { POST_CONFIG as P } from './post.config';
import { asVec4 } from '../tsl/tsl-types';

export interface PostPipeline {
  render(): void;
  /** Rebuilds the graph only when a structural toggle changed; otherwise updates uniforms. */
  setQuality(quality: ResolvedQuality): void;
  setSkyPreset(preset: SkyPreset): void;
  /** 0..1 speed factor; drives chromatic aberration. */
  setSpeedFactor(factor: number): void;
  /** Sun direction, world space; used for screen-space god rays. */
  setSunDirection(direction: Vector3): void;
  dispose(): void;
}

/**
 * TSL post graph: scene pass (MRT when AO or TRAA need normals/velocity),
 * GTAO, god rays, bloom, lens flare, AgX tone mapping (renderOutput),
 * chromatic aberration, vignette, then SMAA or FXAA. Rebuilt when quality
 * toggles change; per-frame values are uniforms.
 */
export function createPostPipeline(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, initial: ResolvedQuality): PostPipeline {
  const pipeline = new RenderPipeline(renderer);
  pipeline.outputColorTransform = false;

  let skyBloom: { strength: number; threshold: number } = { ...P.defaultBloom };
  const bloomStrength = uniform(skyBloom.strength);
  const bloomThreshold = uniform(skyBloom.threshold);
  const caStrength = uniform(0);
  const flareStrength = uniform(0);
  const sunUv = uniform(new Vector2(0.5, 0.5));
  const sunVisible = uniform(0);
  const rayTint = uniform(new Color(...P.godRays.tint));
  let quality = initial;
  let disposeGraph: (() => void) | null = null;
  const sunDir = new Vector3(0, 1, 0);
  const tmp = new Vector3();
  const viewDir = new Vector3();

  const build = (): void => {
    disposeGraph?.();
    const disposables: { dispose(): void }[] = [];
    const scenePass = pass(scene, camera);
    disposables.push(scenePass);
    const wantsNormal = quality.ambientOcclusion;
    const wantsVelocity = quality.antialias === 'taa';
    if (wantsNormal || wantsVelocity) {
      scenePass.setMRT(mrt({ output, normal: packNormalToRGB(normalView), velocity }));
    }
    const sceneColor = scenePass.getTextureNode('output');
    const sceneDepth = scenePass.getTextureNode('depth');
    let color: Node<'vec4'> = sceneColor;

    if (quality.ambientOcclusion) {
      const normalTex = scenePass.getTextureNode('normal');
      const sceneNormal = sample((uv) => unpackRGBToNormal(normalTex.sample(uv)));
      const aoPass = ao(sceneDepth, sceneNormal, camera);
      aoPass.resolutionScale = P.gtao.resolutionScale;
      aoPass.radius.value = P.gtao.radius;
      aoPass.thickness.value = P.gtao.thickness;
      aoPass.scale.value = P.gtao.scale;
      aoPass.samples.value = P.gtao.samples;
      disposables.push(aoPass);
      const occlusion = mix(float(1), aoPass.getTextureNode().r, P.aoIntensity);
      color = vec4(color.rgb.mul(occlusion), color.a);
    }

    if (quality.godRays) {
      const isSky = select(sceneDepth.r.greaterThanEqual(P.godRays.skyDepth), float(1), float(0));
      const nearSun = exp(distance(screenUV, sunUv).mul(-P.godRays.sunFalloff));
      const mask = vec4(color.rgb.mul(isSky).mul(nearSun).mul(rayTint), 1);
      const rays = radialBlur(mask, {
        center: sunUv,
        weight: float(P.godRays.weight),
        decay: float(P.godRays.decay),
        count: int(P.godRays.samples),
        exposure: float(P.godRays.density),
      });
      color = vec4(color.rgb.add(asVec4(rays).rgb.mul(sunVisible)), color.a);
    }

    if (quality.bloom) {
      const bloomPass = bloom(color, bloomStrength, P.bloomRadius, bloomThreshold);
      disposables.push(bloomPass);
      color = vec4(color.rgb.add(bloomPass.rgb), color.a);
      if (quality.lensFlare > 0) {
        const flare = lensflare(bloomPass, {
          threshold: float(P.lensFlare.threshold),
          ghostSamples: float(P.lensFlare.ghostSamples),
          ghostSpacing: float(P.lensFlare.ghostSpacing),
          ghostAttenuationFactor: float(P.lensFlare.ghostAttenuation),
          ghostTint: vec3(...P.lensFlare.tint),
          downSampleRatio: P.lensFlare.downSampleRatio,
        });
        disposables.push(flare);
        color = vec4(color.rgb.add(asVec4(flare).rgb.mul(flareStrength)), color.a);
      }
    }

    if (quality.antialias === 'taa') {
      const traaPass = traa(color, sceneDepth, scenePass.getTextureNode('velocity'), camera);
      disposables.push(traaPass);
      color = traaPass;
    }

    // AgX tone mapping and sRGB output, then display-space effects.
    let display: Node<'vec4'> = renderOutput(color);
    const graded = saturation(display.rgb, P.grade.saturation).sub(0.5).mul(P.grade.contrast).add(0.5).clamp(0, 1);
    display = vec4(graded, display.a);
    if (quality.chromaticAberration) {
      display = asVec4(chromaticAberration(display, caStrength, vec2(0.5, 0.5), float(P.chromaticAberration.scale)));
    }
    if (quality.vignette) {
      const d = distance(screenUV, vec2(0.5, 0.5)).mul(Math.SQRT2);
      const v = smoothstep(P.vignette.radius, P.vignette.radius - P.vignette.softness, d);
      display = vec4(display.rgb.mul(mix(float(1), v, P.vignette.strength)), display.a);
    }
    if (quality.antialias === 'smaa') display = asVec4(smaa(display));
    else if (quality.antialias === 'fxaa') display = asVec4(fxaa(display));

    pipeline.outputNode = display;
    pipeline.needsUpdate = true;
    disposeGraph = () => disposables.forEach((d) => d.dispose());
  };

  const applyBloom = (): void => {
    bloomStrength.value = skyBloom.strength * quality.bloomScale;
    bloomThreshold.value = skyBloom.threshold;
    flareStrength.value = P.lensFlare.strength * quality.lensFlare;
  };

  build();
  applyBloom();

  return {
    render() {
      if (quality.godRays) {
        camera.getWorldDirection(viewDir);
        const facing = viewDir.dot(sunDir);
        tmp.copy(camera.position).addScaledVector(sunDir, P.godRays.projectDistance).project(camera);
        sunUv.value.set(tmp.x * 0.5 + 0.5, 0.5 - tmp.y * 0.5);
        sunVisible.value = Math.max(0, (facing - P.godRays.minFacing) / (1 - P.godRays.minFacing));
      }
      pipeline.render();
    },
    setQuality(next) {
      const rebuild = needsRebuild(quality, next);
      quality = next;
      if (rebuild) build();
      applyBloom();
    },
    setSkyPreset(preset) {
      skyBloom = { strength: preset.bloomStrength, threshold: preset.bloomThreshold };
      applyBloom();
    },
    setSpeedFactor(factor) {
      caStrength.value = quality.chromaticAberration ? factor * P.chromaticAberration.maxStrength : 0;
    },
    setSunDirection(direction) {
      sunDir.copy(direction);
    },
    dispose() {
      disposeGraph?.();
      pipeline.dispose();
    },
  };
}
