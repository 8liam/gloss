import { Color, DoubleSide, FrontSide, MeshPhysicalNodeMaterial, Vector4, type Material, type Texture } from 'three/webgpu';
import {
  float,
  luminance,
  mix,
  mx_worley_noise_float,
  cameraPosition,
  normalWorld,
  normalize,
  pmremTexture,
  positionWorld,
  refract,
  select,
  smoothstep,
  time,
  uniform,
  vec3,
  dot,
} from 'three/tsl';
import { MATERIAL_IDS, type MaterialId } from '../../contracts';
import type { ResolvedQuality } from '../quality/quality';
import { CAUSTICS_CONFIG, FAKE_REFRACTION_CONFIG, FLAT_BLEND, MATERIAL_PARAMS, type MaterialParams } from './materials.config';
import type { CausticVolume, FloatNode, GlossBlend, GlossBlendContext, SurfaceNodes, Vec3Node } from './materials.types';
import { surfacePattern } from './surface-patterns';

/** sRGB hex to a linear-space vec3 constant (Color converts on construction). */
export function rgb(hex: number): Vec3Node {
  const c = new Color(hex);
  return vec3(c.r, c.g, c.b);
}

/**
 * Placeholder gloss-to-flat blend: desaturate toward a flat grey, push
 * roughness up, kill metalness, clearcoat, iridescence and specular. Visibly
 * wired so the flat region reads; src/lib/gloss swaps in the real shader.
 */
export const placeholderGlossBlend: GlossBlend = (surface: SurfaceNodes, { gloss }: GlossBlendContext): SurfaceNodes => {
  const grey = vec3(luminance(surface.color));
  const flatColor = mix(surface.color, grey, FLAT_BLEND.desaturate).mul(rgb(FLAT_BLEND.tint)).mul(FLAT_BLEND.brightness);
  return {
    color: mix(flatColor, surface.color, gloss),
    roughness: mix(float(FLAT_BLEND.roughness), surface.roughness, gloss),
    metalness: surface.metalness.mul(gloss),
    clearcoat: surface.clearcoat.mul(gloss),
    emissive: surface.emissive.mul(gloss),
    specular: surface.specular.mul(gloss),
    iridescence: surface.iridescence.mul(gloss),
  };
};

interface CausticUniforms {
  readonly rect: { value: Vector4 };
  readonly surfaceY: { value: number };
  readonly node: FloatNode;
}

export interface MaterialFactory {
  /** Shared, cached material for a MaterialId. */
  getMaterial(materialId: MaterialId): Material;
  /** Replace the gloss blend (src/lib/gloss hook) and rebuild every material. */
  setGlossBlend(blend: GlossBlend): void;
  /** Rebuild every material for new quality (glass mode, caustics). Meshes keep their references. */
  setQuality(quality: ResolvedQuality): void;
  /** Water volumes that project caustics onto surfaces below them. */
  setCausticVolumes(volumes: readonly CausticVolume[]): void;
  dispose(): void;
}

function createCausticUniforms(): CausticUniforms {
  const rect = uniform(new Vector4(0, 0, 0, 0));
  const surfaceY = uniform(-1e6);
  const insideX = positionWorld.x.greaterThan(rect.x).and(positionWorld.x.lessThan(rect.z));
  const insideZ = positionWorld.z.greaterThan(rect.y).and(positionWorld.z.lessThan(rect.w));
  const below = positionWorld.y.lessThan(surfaceY);
  const depth = surfaceY.sub(positionWorld.y);
  const fade = float(1).sub(smoothstep(0, CAUSTICS_CONFIG.fadeDepth, depth));
  const node = select(insideX.and(insideZ).and(below), fade, float(0));
  return { rect, surfaceY, node };
}

/** Animated caustic net from two drifting Worley layers. */
function causticPattern(): FloatNode {
  const C = CAUSTICS_CONFIG;
  const L = C.secondLayer;
  const t = time.mul(C.speed);
  const p = positionWorld.xz.add(positionWorld.y.mul(C.depthSkew)).mul(C.scale);
  const a = mx_worley_noise_float(vec3(p.x, p.y, t));
  const b = mx_worley_noise_float(vec3(p.x.mul(L.frequency).add(L.offset[0]), p.y.mul(L.frequency).sub(L.offset[1]), t.mul(L.timeScale)));
  return a.min(b).mul(C.gain).pow(C.sharpness).clamp(0, C.maxBrightness);
}

/**
 * @param environment Prefiltered sky environment; the fake-refraction glass path refracts it.
 */
export function createMaterialFactory(glossNode: FloatNode, initialQuality: ResolvedQuality, environment: Texture): MaterialFactory {
  let quality = initialQuality;
  let blend: GlossBlend = placeholderGlossBlend;
  const cache = new Map<MaterialId, MeshPhysicalNodeMaterial>();
  const caustics: CausticUniforms[] = Array.from({ length: CAUSTICS_CONFIG.maxVolumes }, createCausticUniforms);
  const causticMask = caustics.reduce<FloatNode>((acc, c) => acc.add(c.node), float(0)).clamp(0, 1);
  const causticNode = causticMask.mul(causticPattern()).mul(CAUSTICS_CONFIG.intensity).mul(rgb(CAUSTICS_CONFIG.color));

  function configure(material: MeshPhysicalNodeMaterial, id: MaterialId): void {
    const params: MaterialParams = MATERIAL_PARAMS[id];
    const base = rgb(params.color);
    const pattern = surfacePattern(params.pattern, base, rgb(params.accent), params.patternScale);
    const glassLike = params.transmission > 0;
    const fakeRefraction = glassLike && quality.glassMode === 'fake-refraction';

    let surfaceColor: Vec3Node = pattern.color;
    if (fakeRefraction) {
      // Cheap refraction: bend the view ray through the surface and look up the sky environment.
      // No framebuffer copy, so it stays valid inside reflector passes.
      const viewDir = normalize(positionWorld.sub(cameraPosition));
      const behind = pmremTexture(environment, refract(viewDir, normalWorld, 1 / params.ior), float(params.roughness));
      const fresnel = float(1).sub(dot(normalWorld, viewDir.negate()).abs()).pow(FAKE_REFRACTION_CONFIG.fresnelPower);
      surfaceColor = mix(behind.mul(base), vec3(1, 1, 1), fresnel.mul(FAKE_REFRACTION_CONFIG.fresnelWhite));
    }
    const emissiveBase: Vec3Node = rgb(params.emissive).mul(params.emissiveIntensity).add(pattern.emissive.mul(params.emissiveIntensity));
    const surface: SurfaceNodes = {
      color: surfaceColor,
      roughness: float(params.roughness).mul(pattern.roughness).clamp(0.02, 1),
      metalness: float(params.metalness),
      clearcoat: float(params.clearcoat),
      emissive: params.receivesCaustics && quality.caustics ? emissiveBase.add(causticNode) : emissiveBase,
      specular: float(1),
      iridescence: float(params.iridescence),
    };
    const out = blend(surface, { materialId: id, gloss: glossNode });

    material.colorNode = out.color;
    material.roughnessNode = out.roughness;
    material.metalnessNode = out.metalness;
    material.clearcoatNode = out.clearcoat;
    material.clearcoatRoughnessNode = float(params.clearcoatRoughness);
    material.emissiveNode = out.emissive;
    material.specularIntensityNode = out.specular;
    material.iridescenceNode = out.iridescence;
    material.iridescenceIORNode = float(params.iridescenceIOR);
    material.envMapIntensity = params.envIntensity;
    material.sheen = params.sheen;
    material.sheenColor = new Color(params.sheenColor);
    material.sheenNode = params.sheen > 0 ? rgb(params.sheenColor).mul(params.sheen) : null;

    const transmission = glassLike && !fakeRefraction ? params.transmission : 0;
    material.transmission = transmission;
    material.transmissionNode = transmission > 0 ? float(transmission) : null;
    material.thicknessNode = transmission > 0 ? float(params.thickness) : null;
    material.iorNode = float(params.ior);
    material.ior = params.ior;
    material.transparent = fakeRefraction;
    material.opacity = fakeRefraction ? params.fallbackOpacity : 1;
    material.opacityNode = fakeRefraction ? float(params.fallbackOpacity) : null;
    material.depthWrite = !fakeRefraction;
    material.side = glassLike ? DoubleSide : FrontSide;
    material.name = `gloss/${id}`;
    material.needsUpdate = true;
  }

  function getMaterial(id: MaterialId): MeshPhysicalNodeMaterial {
    const cached = cache.get(id);
    if (cached) return cached;
    const material = new MeshPhysicalNodeMaterial();
    configure(material, id);
    cache.set(id, material);
    return material;
  }

  const rebuild = (): void => cache.forEach((material, id) => configure(material, id));

  return {
    getMaterial,
    setGlossBlend(next) {
      blend = next;
      rebuild();
    },
    setQuality(next) {
      quality = next;
      rebuild();
    },
    setCausticVolumes(volumes) {
      caustics.forEach((c, i) => {
        const v = volumes[i];
        if (v) {
          c.rect.value.set(v.rect[0], v.rect[1], v.rect[2], v.rect[3]);
          c.surfaceY.value = v.surfaceY;
        } else {
          c.surfaceY.value = -1e6;
        }
      });
    },
    dispose() {
      cache.forEach((m) => m.dispose());
      cache.clear();
    },
  };
}

/** Every MaterialId, for preloading. */
export const ALL_MATERIAL_IDS = MATERIAL_IDS;
