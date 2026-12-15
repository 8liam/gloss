import { GRAPHICS_PRESETS, LevelSchema, SKY_PRESET_IDS, createDefaultSettings, type GameSettings, type SkyPresetId } from './lib/contracts';
import { BenchRecorder, benchPose, benchSeconds, type BenchResult } from './lib/engine/bench/bench';
import { FLY_CAMERA_CONFIG } from './lib/engine/debug/debug.config';
import { FlyCamera } from './lib/engine/debug/fly-camera';
import { createFrameGraph, type FrameGraph } from './lib/engine/debug/frame-graph';
import { createEngine } from './lib/engine/engine';
import type { CameraPose } from './lib/engine/engine.types';
import { createInputController } from './lib/input/input-controller';
import { SHOWCASE_FLY_START, SHOWCASE_QUERY as Q } from './levels/dev-sandbox/dev-sandbox.config';
import { DEV_SANDBOX_LEVEL } from './levels/dev-sandbox/dev-sandbox.level';
import { createFakeSim } from './levels/dev-sandbox/fake-sim';

declare global {
  interface Window {
    /** Frames rendered; the e2e smoke test waits on it. */
    __glossFrames?: number;
    /** Set when a ?bench run finishes. */
    __glossBench?: BenchResult;
  }
}

function settingsFromQuery(params: URLSearchParams): GameSettings {
  const settings = createDefaultSettings();
  const preset = params.get(Q.preset);
  const match = GRAPHICS_PRESETS.find((p) => p === preset);
  if (match) settings.graphics.preset = match;
  if (params.has(Q.frameGraph)) settings.graphics.showFrameGraph = true;
  if (params.has(Q.noMotion)) settings.accessibility.motionEffects = false;
  const g = settings.graphics;
  for (const key of (params.get(Q.off) ?? '').split(',')) {
    if (key === 'bloom' || key === 'ambientOcclusion' || key === 'reflections' || key === 'volumetricClouds' || key === 'caustics' || key === 'shadows') {
      g[key] = false;
    }
    if (key === 'lensFlare') g.lensFlare = 0;
  }
  return settings;
}

function poseFromQuery(params: URLSearchParams): CameraPose | null {
  const parts = (params.get(Q.pose) ?? '').split(',').map(Number);
  const [x, y, z, yaw, pitch] = parts;
  if (parts.length !== 5 || x === undefined || y === undefined || z === undefined || yaw === undefined || pitch === undefined) return null;
  return parts.every(Number.isFinite) ? { position: [x, y, z], yaw, pitch } : null;
}

function skyFromQuery(params: URLSearchParams): SkyPresetId | null {
  const sky = params.get(Q.sky);
  return SKY_PRESET_IDS.find((id) => id === sky) ?? null;
}

async function boot(): Promise<void> {
  const canvas = document.getElementById('gloss-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('missing #gloss-canvas');
  const params = new URLSearchParams(window.location.search);
  const settings = settingsFromQuery(params);
  const engine = await createEngine(canvas, settings, { forceWebGL: params.has(Q.forceWebGL) });

  const level = LevelSchema.parse(DEV_SANDBOX_LEVEL);
  const sky = skyFromQuery(params);
  engine.loadLevel(sky ? { ...level, sky } : level);
  const sim = createFakeSim(level, !params.has(Q.noPaint));
  const input = createInputController(canvas, settings.input);
  window.addEventListener('resize', () => engine.resize());

  // Dev tools: frame graph and fly camera (F).
  const graph: FrameGraph | null = import.meta.env.DEV && settings.graphics.showFrameGraph ? createFrameGraph(document.body) : null;
  const fly = new FlyCamera(SHOWCASE_FLY_START);
  let flying = params.has(Q.fly);
  if (flying) input.setView(SHOWCASE_FLY_START.yaw, SHOWCASE_FLY_START.pitch);
  if (import.meta.env.DEV) {
    window.addEventListener('keydown', (e) => {
      if (e.code !== FLY_CAMERA_CONFIG.toggleKey || e.repeat) return;
      flying = !flying;
      if (flying) input.setView(SHOWCASE_FLY_START.yaw, SHOWCASE_FLY_START.pitch);
      else engine.setCameraOverride(null);
    });
  }

  const fixedPose = poseFromQuery(params);
  const benchFor = benchSeconds(window.location.search);
  const bench = benchFor === null ? null : new BenchRecorder(benchFor);

  window.__glossFrames = 0;
  let last = performance.now();
  const loop = (now: number): void => {
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    const { snapshot, alpha, events } = sim.step(dt);
    events.forEach((e) => engine.onEvent(e));
    if (bench) engine.setCameraOverride(benchPose(bench.time));
    else if (fixedPose) engine.setCameraOverride(fixedPose);
    else if (flying) engine.setCameraOverride(fly.update(input.sample(), dt));
    engine.render(snapshot, alpha);
    graph?.push(dt * 1000);
    window.__glossFrames = (window.__glossFrames ?? 0) + 1;
    if (bench && !bench.frame(now)) {
      window.__glossBench = bench.finish({
        backend: engine.backend,
        preset: settings.graphics.preset,
        width: canvas.width,
        height: canvas.height,
        pixelRatio: window.devicePixelRatio,
      });
      return;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void boot();
