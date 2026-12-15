import type { GameSettings, GraphicsSettings } from '../../contracts';
import { QUALITY_PRESETS, type CloudMode, type GlassMode, type QualityPreset, type WaterMode } from './quality.config';
import { REDUCED_BLOOM_FACTOR } from '../post/post.config';

type AntialiasMode = GraphicsSettings['antialias'];

/** What actually renders this frame: preset caps combined with player toggles and accessibility. */
export interface ResolvedQuality {
  readonly preset: GraphicsSettings['preset'];
  readonly renderScale: number;
  readonly maxPixelRatio: number;
  readonly shadows: boolean;
  readonly shadowMapSize: number;
  readonly bloom: boolean;
  /** Multiplier on the sky preset's bloom strength. */
  readonly bloomScale: number;
  readonly ambientOcclusion: boolean;
  readonly reflections: boolean;
  readonly ssr: boolean;
  readonly caustics: boolean;
  readonly godRays: boolean;
  /** 0 disables. */
  readonly lensFlare: number;
  readonly chromaticAberration: boolean;
  readonly vignette: boolean;
  readonly motionEffects: boolean;
  readonly antialias: AntialiasMode;
  readonly glassMode: GlassMode;
  readonly waterMode: WaterMode;
  readonly cloudMode: CloudMode;
  readonly cloudSteps: number;
  readonly bubbleCount: number;
  readonly speedLineCount: number;
  readonly reflectionScale: number;
  readonly lodDistance: number;
}

function pickAntialias(wanted: AntialiasMode, allowed: QualityPreset['antialias']): AntialiasMode {
  if (allowed.includes(wanted)) return wanted;
  return allowed[0] ?? 'none';
}

export function resolveQuality(settings: GameSettings): ResolvedQuality {
  const g = settings.graphics;
  const a = settings.accessibility;
  const p: QualityPreset = QUALITY_PRESETS[g.preset];
  const volumetric = g.volumetricClouds && p.cloudMode === 'raymarched';
  return {
    preset: g.preset,
    renderScale: g.renderScale * p.renderScale,
    maxPixelRatio: p.maxPixelRatio,
    shadows: g.shadows && p.shadows,
    shadowMapSize: p.shadowMapSize,
    bloom: g.bloom && p.bloom,
    bloomScale: a.reduceBloom ? REDUCED_BLOOM_FACTOR : 1,
    ambientOcclusion: g.ambientOcclusion && p.ambientOcclusion,
    reflections: g.reflections && p.reflections,
    ssr: g.reflections && p.ssr,
    caustics: g.caustics && p.caustics,
    godRays: g.shadows && p.godRays && !a.photosensitive,
    lensFlare: p.lensFlare && g.bloom && !a.photosensitive ? g.lensFlare : 0,
    chromaticAberration: p.chromaticAberration && a.motionEffects,
    vignette: p.vignette,
    motionEffects: a.motionEffects,
    antialias: pickAntialias(g.antialias, p.antialias),
    glassMode: p.glassMode,
    waterMode: g.reflections ? p.waterMode : 'cheap',
    cloudMode: volumetric ? 'raymarched' : 'billboards',
    cloudSteps: p.cloudSteps,
    bubbleCount: p.bubbleCount,
    speedLineCount: p.speedLineCount,
    reflectionScale: p.reflectionScale,
    lodDistance: p.lodDistance,
  };
}

/** Keys whose change requires rebuilding materials or the post graph rather than a uniform tweak. */
export const STRUCTURAL_QUALITY_KEYS = [
  'shadows',
  'shadowMapSize',
  'bloom',
  'ambientOcclusion',
  'reflections',
  'ssr',
  'caustics',
  'godRays',
  'chromaticAberration',
  'vignette',
  'antialias',
  'glassMode',
  'waterMode',
  'cloudMode',
  'cloudSteps',
  'bubbleCount',
  'speedLineCount',
  'reflectionScale',
] as const satisfies readonly (keyof ResolvedQuality)[];

export function needsRebuild(a: ResolvedQuality, b: ResolvedQuality): boolean {
  return STRUCTURAL_QUALITY_KEYS.some((key) => a[key] !== b[key]) || (a.lensFlare > 0) !== (b.lensFlare > 0);
}
