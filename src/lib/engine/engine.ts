import { Color, PerspectiveCamera, Scene } from 'three/webgpu';
import type { GameEvent, GameSettings, Level } from '../contracts';
import { CameraRig } from './camera/camera-rig';
import { CAMERA_CONFIG } from './camera/camera.config';
import { createSpeedLines, type SpeedLines } from './camera/speed-lines';
import { ENGINE_CONFIG } from './engine.config';
import type { CameraPose, Engine, EngineOptions, ViewAngles } from './engine.types';
import { GlossFieldTexture } from './gloss-field/gloss-field-texture';
import { createMaterialFactory } from './materials/material-factory';
import type { GlossBlend } from './materials/materials.types';
import { buildLevelVisuals, type LevelVisuals } from './meshing/level-mesher';
import { createPostPipeline } from './post/post-pipeline';
import { needsRebuild, resolveQuality, type ResolvedQuality } from './quality/quality';
import { createRenderer } from './renderer/renderer';
import { createSky } from './sky/sky';
import { createWater, type WaterSystem } from './water/water';

export interface EngineInternals {
  /** src/lib/gloss hook: swap the gloss-to-flat blend for every material. */
  setGlossBlend(blend: GlossBlend): void;
  readonly quality: ResolvedQuality;
}

/**
 * GLOSS renderer. Turns Level data and SimSnapshots into the Frutiger Aero
 * world. WebGPU where available, three's WebGL2 backend otherwise.
 */
export async function createEngine(
  canvas: HTMLCanvasElement,
  initialSettings: GameSettings,
  options: EngineOptions = {},
): Promise<Engine & EngineInternals> {
  const { renderer, backend } = await createRenderer(canvas, options.forceWebGL ?? false);
  let settings = initialSettings;
  let quality = resolveQuality(settings);
  renderer.shadowMap.enabled = quality.shadows;

  const scene = new Scene();
  const camera = new PerspectiveCamera(60, 1, CAMERA_CONFIG.near, CAMERA_CONFIG.far);
  scene.add(camera);

  const gloss = new GlossFieldTexture();
  const sky = createSky(renderer, scene, quality);
  const factory = createMaterialFactory(gloss.glossNode, quality, sky.environment);
  const post = createPostPipeline(renderer, scene, camera, quality);
  post.setSkyPreset(sky.preset());
  post.setSunDirection(sky.sunDirection);
  const rig = new CameraRig(camera);
  let speedLines: SpeedLines = createSpeedLines(quality.speedLineCount);
  camera.add(speedLines.mesh);

  let level: Level | null = null;
  let visuals: LevelVisuals | null = null;
  let water: WaterSystem | null = null;
  let override: CameraPose | null = null;
  let localView: ViewAngles | null = null;
  let lastFrame = performance.now();

  const buildWater = (): void => {
    water?.dispose();
    water = null;
    if (!level) return;
    water = createWater(level, quality);
    water.setSun(sky.sunDirection, sky.sun.color);
    const preset = sky.preset();
    water.setSkyColors(new Color(preset.fogColor), new Color(preset.hemiSkyColor));
    factory.setCausticVolumes(water.volumes);
    scene.add(water.root);
  };

  const resize = (): void => {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, quality.maxPixelRatio) * quality.renderScale;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
  };
  resize();

  return {
    backend,
    get quality() {
      return quality;
    },

    loadLevel(next) {
      visuals?.dispose();
      level = next;
      gloss.load(next.glossField);
      sky.setPreset(next.sky);
      post.setSkyPreset(sky.preset());
      post.setSunDirection(sky.sunDirection);
      visuals = buildLevelVisuals(next, factory);
      scene.add(visuals.root);
      buildWater();
    },

    render(snapshot, alpha) {
      const now = performance.now();
      const dt = Math.min((now - lastFrame) / 1000, ENGINE_CONFIG.maxFrameDt);
      lastFrame = now;
      gloss.upload(snapshot.glossField);
      const fov = settings.graphics.fov;
      if (override) rig.applyPose(override, fov);
      else rig.update(snapshot.player, alpha, dt, fov, quality.motionEffects, localView);
      camera.updateMatrixWorld();
      sky.update(camera.position);
      visuals?.update(snapshot, alpha, camera.position, quality.lodDistance);
      const speed = quality.motionEffects ? rig.speedFactor : 0;
      post.setSpeedFactor(speed);
      speedLines.setFactor(speed);
      post.render();
    },

    resize,

    setSettings(next) {
      settings = next;
      const q = resolveQuality(next);
      const rebuild = needsRebuild(quality, q);
      const prev = quality;
      quality = q;
      renderer.shadowMap.enabled = q.shadows;
      post.setQuality(q);
      if (rebuild) {
        // Materials only read glassMode and caustics; recompiling them is the expensive part.
        if (prev.glassMode !== q.glassMode || prev.caustics !== q.caustics) factory.setQuality(q);
        sky.setQuality(q);
        buildWater();
        speedLines.dispose();
        speedLines = createSpeedLines(q.speedLineCount);
        camera.add(speedLines.mesh);
      }
      resize();
    },

    onEvent(event: GameEvent) {
      switch (event.type) {
        case 'player/landed':
          rig.onLanded(event.fallSpeed, quality.motionEffects);
          break;
        default:
          break;
      }
    },

    setCameraOverride(pose) {
      override = pose;
    },

    setLocalView(view) {
      localView = view;
    },

    setGlossBlend(blend) {
      factory.setGlossBlend(blend);
    },

    dispose() {
      visuals?.dispose();
      water?.dispose();
      speedLines.dispose();
      sky.dispose();
      post.dispose();
      factory.dispose();
      gloss.dispose();
      renderer.dispose();
    },
  };
}
