import { GRAPHICS_PRESETS, LevelSchema, SKY_PRESET_IDS, createDefaultSettings, type GameSettings, type GraphicsSettings, type SkyPresetId } from './lib/contracts';
import type { BenchRecorder, BenchResult } from './lib/engine/bench/bench';
import { BENCH_CONFIG } from './lib/engine/bench/bench.config';
import { FLY_CAMERA_CONFIG } from './lib/engine/debug/debug.config';
import type { FlyCamera } from './lib/engine/debug/fly-camera';
import type { FrameGraph } from './lib/engine/debug/frame-graph';
import { createEngine } from './lib/engine/engine';
import type { CameraPose } from './lib/engine/engine.types';
import { createInputController } from './lib/input/input-controller';
import { SHOWCASE_FLY_START, SHOWCASE_QUERY as Q } from './levels/dev-sandbox/dev-sandbox.config';
import { DEV_SANDBOX_LEVEL } from './levels/dev-sandbox/dev-sandbox.level';
import { createFakeSim } from './levels/dev-sandbox/fake-sim';

// Engine showcase on the dev sandbox: fly camera (F), ?bench, ?pose, ?preset. Served at showcase.html.
declare global {
  interface Window {
    /** Frames rendered; the e2e smoke test waits on it. */
    __glossFrames?: number;
    /** Set when a ?bench run finishes. */
    __glossBench?: BenchResult;
    /** Set with ?testhook: runtime settings changes for e2e. */
    __glossShowcase?: { setPreset(preset: GraphicsSettings['preset']): void };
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
  if (params.has(Q.testHook)) {
    window.__glossShowcase = { setPreset: (preset) => engine.setSettings({ ...settings, graphics: { ...settings.graphics, preset } }) };
  }

  // Dev tools load on demand so they stay out of the main chunk: frame graph, fly camera (F), bench.
  const graph: FrameGraph | null =
    import.meta.env.DEV && settings.graphics.showFrameGraph
      ? (await import('./lib/engine/debug/frame-graph')).createFrameGraph(document.body)
      : null;
  let fly: FlyCamera | null = null;
  const loadFly = async (): Promise<FlyCamera> => {
    fly ??= new (await import('./lib/engine/debug/fly-camera')).FlyCamera(SHOWCASE_FLY_START);
    return fly;
  };
  let flying = false;
  const startFlying = async (): Promise<void> => {
    await loadFly();
    input.setView(SHOWCASE_FLY_START.yaw, SHOWCASE_FLY_START.pitch);
    flying = true;
  };
  if (params.has(Q.fly)) await startFlying();
  if (import.meta.env.DEV) {
    window.addEventListener('keydown', (e) => {
      if (e.code !== FLY_CAMERA_CONFIG.toggleKey || e.repeat) return;
      if (flying) {
        flying = false;
        engine.setCameraOverride(null);
      } else {
        void startFlying();
      }
    });
  }

  const fixedPose = poseFromQuery(params);
  let bench: BenchRecorder | null = null;
  let benchPose: ((t: number) => CameraPose) | null = null;
  if (params.has(BENCH_CONFIG.query)) {
    const mod = await import('./lib/engine/bench/bench');
    const seconds = mod.benchSeconds(window.location.search);
    bench = seconds === null ? null : new mod.BenchRecorder(seconds);
    benchPose = mod.benchPose;
  }

  window.__glossFrames = 0;
  let last = performance.now();
  const loop = (now: number): void => {
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    const { snapshot, alpha, events } = sim.step(dt);
    events.forEach((e) => engine.onEvent(e));
    if (bench && benchPose) engine.setCameraOverride(benchPose(bench.time));
    else if (fixedPose) engine.setCameraOverride(fixedPose);
    else if (flying && fly) engine.setCameraOverride(fly.update(input.sample(), dt));
    // Render-rate mouse look for the local player; the fake sim's own yaw drives the camera when unlocked.
    engine.setLocalView(input.locked && !flying ? input.view() : null);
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
