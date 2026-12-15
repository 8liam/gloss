import { ACESFilmicToneMapping, AgXToneMapping, PCFShadowMap, SRGBColorSpace, WebGPURenderer } from 'three/webgpu';
import { RENDERER_CONFIG, type RendererBackend } from './renderer.config';

export interface CreatedRenderer {
  readonly renderer: WebGPURenderer;
  readonly backend: RendererBackend;
}

function detectBackend(renderer: WebGPURenderer): RendererBackend {
  const backend: unknown = renderer.backend;
  if (typeof backend === 'object' && backend !== null && 'isWebGPUBackend' in backend && backend.isWebGPUBackend === true) {
    return 'webgpu';
  }
  return 'webgl2';
}

/** WebGPU where available, three's WebGL2 backend otherwise. Logs which one is active. */
export async function createRenderer(canvas: HTMLCanvasElement, forceWebGL: boolean): Promise<CreatedRenderer> {
  const renderer = new WebGPURenderer({
    canvas,
    antialias: false,
    forceWebGL,
    powerPreference: 'high-performance',
  });
  await renderer.init();
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = RENDERER_CONFIG.toneMapping === 'agx' ? AgXToneMapping : ACESFilmicToneMapping;
  renderer.toneMappingExposure = RENDERER_CONFIG.exposure;
  renderer.shadowMap.type = PCFShadowMap;
  const backend = detectBackend(renderer);
  console.info(`${RENDERER_CONFIG.logPrefix} renderer backend: ${backend}`);
  return { renderer, backend };
}
