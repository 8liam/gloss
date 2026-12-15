export const RENDERER_BACKENDS = ['webgpu', 'webgl2'] as const;
export type RendererBackend = (typeof RENDERER_BACKENDS)[number];

export const RENDERER_CONFIG = {
  logPrefix: '[gloss]',
  /** AgX keeps saturated aqua and sky blues from clipping to cyan. */
  toneMapping: 'agx',
  exposure: 1.15,
} as const satisfies {
  logPrefix: string;
  toneMapping: 'agx' | 'aces';
  exposure: number;
};
