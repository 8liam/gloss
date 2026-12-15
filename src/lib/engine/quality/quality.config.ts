import type { GraphicsSettings } from '../../contracts';

/**
 * Quality presets. Each preset caps what the player's GraphicsSettings toggles
 * may turn on: a feature renders only when the preset allows it and the
 * player has not switched it off. Render scale multiplies the player's scale.
 *
 * Frame budget: `high` must hold 60 fps (16.7 ms, p95 under 16.7 ms) at 1920x1080 on
 * an M1 MacBook Air. That is why no preset renders above device pixel ratio 1: a
 * retina Air would otherwise shade 2560x1600 or more. Medium caps at 1 too, so it
 * never draws more pixels than high. See docs/qa/engine.md for measured numbers.
 */
export const GLASS_MODES = ['transmission', 'fake-refraction'] as const;
export type GlassMode = (typeof GLASS_MODES)[number];

export const WATER_MODES = ['reflective', 'cheap'] as const;
export type WaterMode = (typeof WATER_MODES)[number];

export const CLOUD_MODES = ['raymarched', 'billboards'] as const;
export type CloudMode = (typeof CLOUD_MODES)[number];

export type GraphicsPreset = GraphicsSettings['preset'];

export interface QualityPreset {
  /** Multiplies settings.graphics.renderScale. */
  readonly renderScale: number;
  /** Cap on devicePixelRatio before render scale. */
  readonly maxPixelRatio: number;
  readonly shadows: boolean;
  readonly shadowMapSize: number;
  readonly bloom: boolean;
  readonly ambientOcclusion: boolean;
  readonly reflections: boolean;
  /** Screen-space reflections on top of the planar water reflector. */
  readonly ssr: boolean;
  readonly caustics: boolean;
  readonly godRays: boolean;
  readonly lensFlare: boolean;
  readonly chromaticAberration: boolean;
  readonly vignette: boolean;
  /** Allowed AA modes; anything else degrades to the first entry. */
  readonly antialias: readonly GraphicsSettings['antialias'][];
  readonly glassMode: GlassMode;
  readonly waterMode: WaterMode;
  readonly cloudMode: CloudMode;
  readonly cloudSteps: number;
  readonly bubbleCount: number;
  readonly speedLineCount: number;
  /** Reflector render target scale for water. */
  readonly reflectionScale: number;
  /** Metres from the camera to a chunk's bounds beyond which it drops detail (the LOD hook squares it). */
  readonly lodDistance: number;
}

export const QUALITY_PRESETS = {
  potato: {
    renderScale: 0.67,
    maxPixelRatio: 1,
    shadows: false,
    shadowMapSize: 512,
    bloom: true,
    ambientOcclusion: false,
    reflections: false,
    ssr: false,
    caustics: false,
    godRays: false,
    lensFlare: false,
    chromaticAberration: false,
    vignette: true,
    antialias: ['none', 'fxaa'],
    glassMode: 'fake-refraction',
    waterMode: 'cheap',
    cloudMode: 'billboards',
    cloudSteps: 0,
    bubbleCount: 48,
    speedLineCount: 24,
    reflectionScale: 0.25,
    lodDistance: 60,
  },
  low: {
    renderScale: 0.85,
    maxPixelRatio: 1,
    shadows: true,
    shadowMapSize: 1024,
    bloom: true,
    ambientOcclusion: false,
    reflections: true,
    ssr: false,
    caustics: true,
    godRays: false,
    lensFlare: true,
    chromaticAberration: true,
    vignette: true,
    antialias: ['fxaa', 'none'],
    glassMode: 'fake-refraction',
    waterMode: 'reflective',
    cloudMode: 'billboards',
    cloudSteps: 0,
    bubbleCount: 96,
    speedLineCount: 48,
    reflectionScale: 0.35,
    lodDistance: 120,
  },
  medium: {
    renderScale: 1,
    maxPixelRatio: 1,
    shadows: true,
    shadowMapSize: 2048,
    bloom: true,
    ambientOcclusion: true,
    reflections: true,
    ssr: false,
    caustics: true,
    godRays: true,
    lensFlare: true,
    chromaticAberration: true,
    vignette: true,
    antialias: ['smaa', 'fxaa', 'taa', 'none'],
    glassMode: 'transmission',
    waterMode: 'reflective',
    cloudMode: 'raymarched',
    cloudSteps: 12,
    bubbleCount: 160,
    speedLineCount: 64,
    reflectionScale: 0.5,
    lodDistance: 200,
  },
  high: {
    renderScale: 1,
    maxPixelRatio: 1,
    shadows: true,
    shadowMapSize: 2048,
    bloom: true,
    ambientOcclusion: true,
    reflections: true,
    ssr: false,
    caustics: true,
    godRays: true,
    lensFlare: true,
    chromaticAberration: true,
    vignette: true,
    antialias: ['smaa', 'taa', 'fxaa', 'none'],
    glassMode: 'transmission',
    waterMode: 'reflective',
    cloudMode: 'raymarched',
    cloudSteps: 20,
    bubbleCount: 256,
    speedLineCount: 96,
    reflectionScale: 0.6,
    lodDistance: 320,
  },
} as const satisfies Record<GraphicsPreset, QualityPreset>;
