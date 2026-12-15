import type { MaterialId } from '../../contracts';

/** Procedural surface detail applied on top of the base colour. */
export const SURFACE_PATTERNS = ['none', 'tile', 'grass', 'sand', 'concrete', 'wood', 'screen', 'foliage', 'brushed', 'water', 'glass'] as const;
export type SurfacePattern = (typeof SURFACE_PATTERNS)[number];

/**
 * Physically based placeholder parameters, one entry per MaterialId. Art
 * tunes these; nothing in the factory hard-codes a look. Colours are sRGB hex.
 */
export interface MaterialParams {
  readonly color: number;
  /** Second colour for patterns (grout, blade tips, grain, scanlines). */
  readonly accent: number;
  readonly roughness: number;
  readonly metalness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
  /** 0 = opaque. Glass and water only. */
  readonly transmission: number;
  readonly ior: number;
  /** Metres, for transmission. */
  readonly thickness: number;
  readonly iridescence: number;
  readonly iridescenceIOR: number;
  readonly sheen: number;
  readonly sheenColor: number;
  readonly emissive: number;
  readonly emissiveIntensity: number;
  readonly envIntensity: number;
  readonly pattern: SurfacePattern;
  /** Pattern repeats per metre. */
  readonly patternScale: number;
  /** Receives projected caustics when under a water surface. */
  readonly receivesCaustics: boolean;
  /** Opacity for the fake-refraction glass fallback. */
  readonly fallbackOpacity: number;
}

const BASE: MaterialParams = {
  color: 0xffffff,
  accent: 0xffffff,
  roughness: 0.5,
  metalness: 0,
  clearcoat: 0,
  clearcoatRoughness: 0.1,
  transmission: 0,
  ior: 1.5,
  thickness: 0,
  iridescence: 0,
  iridescenceIOR: 1.3,
  sheen: 0,
  sheenColor: 0xffffff,
  emissive: 0x000000,
  emissiveIntensity: 0,
  envIntensity: 1,
  pattern: 'none',
  patternScale: 1,
  receivesCaustics: false,
  fallbackOpacity: 1,
};

export const MATERIAL_PARAMS = {
  glass: {
    ...BASE,
    color: 0xc8f4ff,
    accent: 0x7fe3ff,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    transmission: 1,
    ior: 1.45,
    thickness: 0.6,
    iridescence: 0.55,
    iridescenceIOR: 1.35,
    envIntensity: 1.4,
    fallbackOpacity: 0.38,
    pattern: 'glass',
    patternScale: 1,
    /** Scales the glass sweep (pattern emissive); glass has no base emission. */
    emissiveIntensity: 1,
  },
  'glossy-plastic': {
    ...BASE,
    color: 0x2fb7ff,
    accent: 0xffffff,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envIntensity: 1.2,
  },
  chrome: { ...BASE, color: 0xf4fbff, roughness: 0.05, metalness: 1, clearcoat: 0.6, envIntensity: 1.5, pattern: 'brushed', patternScale: 6 },
  water: {
    ...BASE,
    color: 0x36c0bb,
    accent: 0x73ded7,
    roughness: 0.04,
    transmission: 0.85,
    ior: 1.333,
    thickness: 1.5,
    clearcoat: 1,
    envIntensity: 1.3,
    pattern: 'water',
    patternScale: 0.6,
    fallbackOpacity: 0.7,
  },
  grass: {
    ...BASE,
    color: 0x58d23c,
    accent: 0xb8f55a,
    roughness: 0.75,
    sheen: 0.6,
    sheenColor: 0xd8ff9a,
    pattern: 'grass',
    patternScale: 1.4,
    receivesCaustics: true,
  },
  sand: { ...BASE, color: 0xfbe0a8, accent: 0xf0c27a, roughness: 0.9, pattern: 'sand', patternScale: 3, receivesCaustics: true },
  tile: {
    ...BASE,
    color: 0xf4fdff,
    accent: 0x9fdcee,
    roughness: 0.18,
    clearcoat: 0.8,
    clearcoatRoughness: 0.08,
    pattern: 'tile',
    patternScale: 1.6,
    receivesCaustics: true,
  },
  concrete: { ...BASE, color: 0xe9eef2, accent: 0xc9d3db, roughness: 0.7, pattern: 'concrete', patternScale: 0.8, receivesCaustics: true },
  foliage: {
    ...BASE,
    color: 0x34c24a,
    accent: 0x9ef07a,
    roughness: 0.55,
    sheen: 0.8,
    sheenColor: 0xe0ffb0,
    clearcoat: 0.3,
    pattern: 'foliage',
    patternScale: 2.5,
  },
  metal: { ...BASE, color: 0xd6e4ee, roughness: 0.32, metalness: 1, pattern: 'brushed', patternScale: 10 },
  cloud: {
    ...BASE,
    color: 0xffffff,
    accent: 0xe4f4ff,
    roughness: 0.95,
    sheen: 1,
    sheenColor: 0xdff3ff,
    emissive: 0xeaf7ff,
    emissiveIntensity: 0.25,
  },
  screen: {
    ...BASE,
    color: 0x0b2a4a,
    accent: 0x63e6ff,
    roughness: 0.08,
    clearcoat: 1,
    emissive: 0x3fb8ff,
    emissiveIntensity: 1.6,
    pattern: 'screen',
    patternScale: 1.5,
  },
  rubber: { ...BASE, color: 0x2c3e50, roughness: 0.85, receivesCaustics: true },
  wood: {
    ...BASE,
    color: 0xd9a066,
    accent: 0xb07a45,
    roughness: 0.5,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
    pattern: 'wood',
    patternScale: 1,
    receivesCaustics: true,
  },
} as const satisfies Record<MaterialId, MaterialParams>;

/** Placeholder gloss-to-flat blend. src/lib/gloss replaces it with the real cross-fade. */
export const FLAT_BLEND = {
  /** 0 keeps colour, 1 = greyscale. */
  desaturate: 0.85,
  /** Flat world tint, multiplied after desaturation. */
  tint: 0xd8dde2,
  roughness: 0.95,
  brightness: 0.92,
} as const;

/** Projected underwater caustics. */
export const CAUSTICS_CONFIG = {
  /** Most water volumes that cast caustics at once. */
  maxVolumes: 4,
  scale: 0.9,
  speed: 0.35,
  sharpness: 6,
  intensity: 1.4,
  /** Metres below the surface over which caustics fade out. */
  fadeDepth: 6,
  color: 0xc9fbff,
  /** World Y shifts the pattern so walls do not show vertical streaks. */
  depthSkew: 0.35,
  /** Second Worley layer relative to the first: frequency, XZ offset, time scale. */
  secondLayer: { frequency: 1.37, offset: [3.1, 1.7], timeScale: 1.3 },
  /** Pre-sharpen gain and post-sharpen clamp. */
  gain: 1.6,
  maxBrightness: 2,
} as const;

/** Fake-refraction glass (potato, low): fresnel edge whitening. */
export const FAKE_REFRACTION_CONFIG = {
  fresnelPower: 3,
  /** 0..1, how far grazing angles fade to white. */
  fresnelWhite: 0.6,
} as const;
