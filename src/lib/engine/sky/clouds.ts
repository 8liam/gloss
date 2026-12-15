import {
  BackSide,
  Color,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  NormalBlending,
  SphereGeometry,
  Sprite,
  SpriteNodeMaterial,
  Vector3,
  type Object3D,
} from 'three/webgpu';
import {
  Break,
  Fn,
  If,
  Loop,
  cameraPosition,
  dot,
  exp,
  float,
  interleavedGradientNoise,
  max,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalize,
  positionWorld,
  screenCoordinate,
  smoothstep,
  time,
  uniform,
  uv,
  vec3,
  vec4,
} from 'three/tsl';
import type { CloudMode } from '../quality/quality.config';
import { SKY_CONFIG, type SkyPreset } from './sky.config';

export interface Clouds {
  readonly object: Object3D;
  setPreset(preset: SkyPreset): void;
  setSunDirection(direction: Vector3): void;
  dispose(): void;
}

/** Deterministic PRNG so billboard layouts are stable between runs. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createUniforms() {
  return {
    coverage: uniform(0.5),
    density: uniform(1),
    light: uniform(new Color(0xffffff)),
    shade: uniform(new Color(0xb4d4f0)),
    sunDir: uniform(new Vector3(0, 1, 0)),
  };
}
type CloudUniforms = ReturnType<typeof createUniforms>;

/**
 * Raymarched 2.5D cumulus on a back-faced dome. A cheap 2D noise map sets how tall each puff
 * grows above a flat base, so clouds read as domes with crisp edges; one 3D octave roughens
 * the surface. March length is capped and the start jittered per pixel so low-elevation rays
 * neither smear nor band. Shading runs from cloudShadeColor at the base to cloudColor on top.
 */
function raymarchedClouds(steps: number, u: CloudUniforms): Mesh {
  const { coverage, density, light, shade, sunDir } = u;
  const M = SKY_CONFIG.cumulus;
  const span = SKY_CONFIG.cloudTop - SKY_CONFIG.cloudBase;

  const shader = Fn(() => {
    const dir = normalize(positionWorld.sub(cameraPosition)).toVar();
    const up = max(dir.y, float(M.minUp));
    const t0 = float(SKY_CONFIG.cloudBase).sub(cameraPosition.y).div(up).max(0);
    const t1 = float(SKY_CONFIG.cloudTop).sub(cameraPosition.y).div(up).max(0).min(t0.add(M.maxMarch));
    const stepLen = t1.sub(t0).div(steps);
    const jitter = interleavedGradientNoise(screenCoordinate);
    const transmittance = float(1).toVar();
    const colour = vec3(0, 0, 0).toVar();
    const wind = vec3(...SKY_CONFIG.cloudWind).mul(time);
    const silver = dot(dir, sunDir).max(0).pow(M.silverPower).mul(M.silverAmount);
    const threshold = float(1).sub(coverage);
    Loop(steps, ({ i }) => {
      const t = t0.add(stepLen.mul(float(i).add(jitter)));
      const p = cameraPosition.add(dir.mul(t)).add(wind);
      const h = p.y.sub(SKY_CONFIG.cloudBase).div(span).clamp(0, 1);
      const q = p.mul(SKY_CONFIG.cloudNoiseScale);
      const xz = q.xz.mul(M.mapScale);
      // One map octave: a third inlined noise per step crashes swiftshader's WebGL2, and a fractal call costs ~3 ms.
      const map = mx_noise_float(xz).mul(0.5).add(0.5);
      // Puff height as a fraction of the slab: 0 at the coverage threshold, domeHeight at map 1.
      const top = map.sub(threshold).div(threshold.oneMinus().max(0.05)).max(0).pow(M.domePower).mul(M.domeHeight);
      const detail = mx_noise_float(q.mul(M.detailScale)).mul(M.detailAmount);
      const shape = top.sub(h).add(detail);
      const base = smoothstep(0, M.baseSoftness, h);
      const d = smoothstep(0, M.edge, shape).mul(base).mul(density);
      const absorb = exp(d.mul(stepLen).mul(-SKY_CONFIG.cloudExtinction));
      // Lit from above: shade at the flat base, light colour toward each dome's top.
      const litAmount = h.div(top.max(0.001)).mul(M.heightLight).add(M.ambientLight).clamp(0, 1);
      const lit = mix(shade, light, litAmount).add(silver).mul(SKY_CONFIG.cloudBrightness);
      colour.addAssign(lit.mul(transmittance).mul(float(1).sub(absorb)));
      transmittance.mulAssign(absorb);
      If(transmittance.lessThan(M.opaqueCutoff), () => {
        Break();
      });
    });
    const horizonFade = float(1).sub(smoothstep(SKY_CONFIG.cloudFadeDistance * 0.4, SKY_CONFIG.cloudFadeDistance, t0));
    const alpha = float(1).sub(transmittance).mul(horizonFade).mul(smoothstep(0, M.horizonCut, dir.y));
    return vec4(colour.div(max(float(1).sub(transmittance), float(0.001))), alpha);
  });

  const material = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthWrite: false, fog: false });
  material.colorNode = shader();
  material.blending = NormalBlending;
  const mesh = new Mesh(new SphereGeometry(SKY_CONFIG.cloudDomeRadius, 32, 16), material);
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  mesh.name = 'clouds/raymarched';
  return mesh;
}

/** Potato path: soft procedural puffs on camera-facing sprites. */
function billboardClouds(u: CloudUniforms): Group {
  const cfg = SKY_CONFIG.billboard;
  const { light, shade, coverage } = u;
  const material = new SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  const st = uv().sub(0.5).mul(2);
  const r = st.length();
  const puff = mx_fractal_noise_float(vec3(st.mul(1.6), time.mul(0.01)), 3).mul(0.35).add(0.75);
  const alpha = float(1).sub(smoothstep(0.25, 1, r.div(puff))).mul(coverage.mul(1.6).clamp(0, 1));
  material.colorNode = vec4(mix(shade, light, st.y.mul(-0.5).add(0.6).clamp(0, 1)).mul(SKY_CONFIG.cloudBrightness), alpha);
  material.blending = NormalBlending;
  const group = new Group();
  group.name = 'clouds/billboards';
  const rand = mulberry32(cfg.seed);
  for (let i = 0; i < cfg.count; i++) {
    const s = new Sprite(material);
    const angle = (i / cfg.count) * Math.PI * 2 + rand() * 0.4;
    const dist = cfg.radius * (0.6 + rand() * 0.6);
    s.position.set(Math.sin(angle) * dist, cfg.minAltitude + rand() * (cfg.maxAltitude - cfg.minAltitude), Math.cos(angle) * dist);
    const scale = cfg.minScale + rand() * (cfg.maxScale - cfg.minScale);
    s.scale.set(scale * 1.8, scale, 1);
    group.add(s);
  }
  return group;
}

export function createClouds(mode: CloudMode, steps: number): Clouds {
  const u = createUniforms();
  const object: Object3D = mode === 'raymarched' ? raymarchedClouds(steps, u) : billboardClouds(u);
  return {
    object,
    setPreset(preset) {
      u.coverage.value = preset.cloudCoverage;
      u.density.value = preset.cloudDensity;
      u.light.value.set(preset.cloudColor);
      u.shade.value.set(preset.cloudShadeColor);
    },
    setSunDirection(direction) {
      u.sunDir.value.copy(direction);
    },
    dispose() {
      object.traverse((o) => {
        if (o instanceof Mesh || o instanceof Sprite) {
          o.geometry.dispose();
          const m: unknown = o.material;
          if (m instanceof MeshBasicNodeMaterial || m instanceof SpriteNodeMaterial) m.dispose();
        }
      });
      object.removeFromParent();
    },
  };
}
