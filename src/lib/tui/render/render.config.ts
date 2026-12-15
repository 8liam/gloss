import type { CharacterId, MaterialId } from '../../contracts';
import type { SpriteKind } from './render.types';

/** Clarity (flat) palette from docs/style-guide.md. */
export const FLAT_PALETTE = {
  sky: 0xf2f2f2,
  panel: 0xf6f7f7,
  line: 0xe0e2e4,
  mid: 0xa9a4a2,
  dim: 0x70726f,
  outline: 0x151e21,
  accent: 0x0082c3,
} as const;

/** Aero tokens used by sprites and effects (docs/style-guide.md). */
export const AERO_PALETTE = {
  white: 0xffffff,
  splashWhite: 0xeafbfd,
  glassGreen: 0x3e9a3a,
  glassGreenHi: 0x9fcd61,
  morpho: 0x3d8de9,
  aquaFoam: 0x73ded7,
  aquaShallow: 0x36c0bb,
  gelBlue: 0x32659b,
  ink: 0x0c2b5f,
  lime: 0xbbca2e,
  chromeHi: 0xd9dad8,
  chromeMid: 0xa3a19c,
} as const;

/** Software renderer tuning. Distances are Source units. */
export const RENDER_CONFIG = {
  /** Near clip plane distance. */
  near: 2,
  /** Faces past this distance are skipped; fog is full by then. */
  far: 14000,
  fogStart: 2500,
  fogEnd: 12000,
  /** Lambert terms for glossy surfaces. */
  ambient: 0.72,
  diffuse: 0.45,
  /** How far the hemisphere ambient takes the sky preset's tint (0 = white light). */
  hemiTint: 0.35,
  /** Faces that look down get this fraction of the ambient. */
  groundAmbient: 0.8,
  /** How much the top of a wall brightens: the Aero gradient. */
  gradientLift: 0.22,
  /** Fresnel rim toward the sky colour. */
  rimPower: 2,
  /** Flat surfaces use two light steps and no specular. */
  flatLitStep: 0.5,
  flatShadow: 0.86,
  /** Added to a material's brightness before it maps onto the Clarity greys, so dark materials stay light. */
  flatBrightnessBias: 0.2,
  /** Gloss field value where the blend from flat to gloss starts and ends. */
  glossBlend: { from: 0.25, to: 0.75 },
  /** Below this gloss value, polygon edges get the flat outline. */
  outlineBelow: 0.5,
  /** Depth ratio between neighbours that counts as an edge. */
  outlineDepthRatio: 1.08,
  /** World-space checker that gives floors and walls a sense of speed. */
  checkerSize: 64,
  checkerContrast: 0.05,
  /** The checker fades out with distance so far floors do not band. */
  checkerFadeStart: 500,
  checkerFadeEnd: 1800,
  /** Sun disc and glow, as cosines of the angle from the sun. */
  sunDisc: 0.9994,
  sunGlow: 0.97,
  sunGlowStrength: 0.35,
  /** Below the horizon the sky darkens toward this fraction of the horizon colour. */
  groundSkyShade: 0.75,
} as const;

interface MaterialLook {
  /** Specular strength, 0 = matte. */
  readonly spec: number;
  readonly shininess: number;
  /** Fresnel reflection toward the sky, 0..1. */
  readonly rim: number;
  /** 0 = opaque. Glass and water blend over what is behind. */
  readonly opacity: number;
}

/** Per-material shading on top of MATERIAL_PARAMS colours. */
export const MATERIAL_LOOKS = {
  glass: { spec: 0.9, shininess: 40, rim: 0.55, opacity: 0.42 },
  'glossy-plastic': { spec: 0.75, shininess: 28, rim: 0.25, opacity: 1 },
  chrome: { spec: 1, shininess: 60, rim: 0.6, opacity: 1 },
  water: { spec: 0.8, shininess: 50, rim: 0.4, opacity: 0.72 },
  grass: { spec: 0.15, shininess: 8, rim: 0.05, opacity: 1 },
  sand: { spec: 0.05, shininess: 4, rim: 0, opacity: 1 },
  tile: { spec: 0.4, shininess: 24, rim: 0.15, opacity: 1 },
  concrete: { spec: 0.1, shininess: 6, rim: 0.05, opacity: 1 },
  foliage: { spec: 0.2, shininess: 10, rim: 0.05, opacity: 1 },
  metal: { spec: 0.6, shininess: 30, rim: 0.35, opacity: 1 },
  cloud: { spec: 0.1, shininess: 4, rim: 0.2, opacity: 1 },
  screen: { spec: 0.5, shininess: 36, rim: 0.2, opacity: 1 },
  rubber: { spec: 0.1, shininess: 6, rim: 0, opacity: 1 },
  wood: { spec: 0.2, shininess: 12, rim: 0.05, opacity: 1 },
} as const satisfies Record<MaterialId, MaterialLook>;

/** Sprite colours by character. */
export const CHARACTER_COLORS = {
  wren: 0x2fb7ff,
  pip: 0x73ded7,
  plain: 0xa9a4a2,
  ada: 0xbbca2e,
  dash: 0xff8a3d,
  mika: 0xb05dae,
  citizen: 0x32659b,
} as const satisfies Record<CharacterId, number>;

/** Sprite sizes in Source units: width and height, and how far above the entity position its base sits. */
export const SPRITE_SIZES = {
  npc: { width: 30, height: 72, lift: 0 },
  flattener: { width: 44, height: 44, lift: 40 },
  orb: { width: 22, height: 22, lift: 30 },
  dropoff: { width: 40, height: 10, lift: 2 },
  fish: { width: 26, height: 14, lift: 40 },
  gadget: { width: 18, height: 18, lift: 30 },
  wallpaper: { width: 26, height: 20, lift: 36 },
  ghost: { width: 30, height: 72, lift: 0 },
  /** A locked area exit: a flat grey barrier across a pier. */
  barrier: { width: 180, height: 110, lift: 0 },
} as const satisfies Record<SpriteKind, { width: number; height: number; lift: number }>;

/** Sprites farther than this are skipped. */
export const SPRITE_MAX_DISTANCE = 6000;
/** Ghost sprites blend this much over the scene. */
export const GHOST_OPACITY = 0.45;

/** Speed lines and camera kick. Speeds are horizontal u/s. */
export const MOTION_CONFIG = {
  speedFactor: { minSpeed: 420, maxSpeed: 1400 },
  fovKick: { minSpeed: 320, maxSpeed: 1300, maxDegrees: 12, response: 4 },
  speedLines: { threshold: 0.35, count: 48, maxOpacity: 0.55, color: 0xeaffff, innerRadius: 0.45, length: 0.35, speed: 1.6 },
  /** Strike vignette: fraction of the half-screen from the edge that goes flat. */
  strikeEdge: [0, 0.22, 0.4],
} as const;
