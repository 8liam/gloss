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
  Fn,
  Loop,
  cameraPosition,
  dot,
  exp,
  float,
  max,
  mix,
  mx_fractal_noise_float,
  normalize,
  positionWorld,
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

/** Raymarched cumulus slab on a back-faced dome: N density samples between cloudBase and cloudTop. */
function raymarchedClouds(steps: number, u: CloudUniforms): Mesh {
  const { coverage, density, light, shade, sunDir } = u;

  const shader = Fn(() => {
    const dir = normalize(positionWorld.sub(cameraPosition)).toVar();
    const out = vec4(0, 0, 0, 0).toVar();
    const up = max(dir.y, float(0.0001));
    const t0 = float(SKY_CONFIG.cloudBase).sub(cameraPosition.y).div(up).max(0);
    const t1 = float(SKY_CONFIG.cloudTop).sub(cameraPosition.y).div(up).max(0);
    const stepLen = t1.sub(t0).div(steps);
    const transmittance = float(1).toVar();
    const colour = vec3(0, 0, 0).toVar();
    const wind = vec3(...SKY_CONFIG.cloudWind).mul(time);
    const sunAmount = dot(dir, sunDir).max(0);
    const silver = sunAmount.pow(8).mul(0.6);
    Loop(steps, ({ i }) => {
      const t = t0.add(stepLen.mul(float(i).add(0.5)));
      const p = cameraPosition.add(dir.mul(t)).add(wind);
      const h = p.y.sub(SKY_CONFIG.cloudBase).div(SKY_CONFIG.cloudTop - SKY_CONFIG.cloudBase).clamp(0, 1);
      const shape = smoothstep(0, 0.25, h).mul(float(1).sub(smoothstep(0.6, 1, h)));
      const n = mx_fractal_noise_float(p.mul(SKY_CONFIG.cloudNoiseScale), 4).mul(0.5).add(0.5);
      const d = n.sub(float(1).sub(coverage)).mul(shape).mul(density).max(0).mul(2.5);
      const absorb = exp(d.mul(stepLen).mul(-SKY_CONFIG.cloudExtinction));
      const lit = mix(shade, light, h.mul(0.7).add(0.3)).add(silver).mul(SKY_CONFIG.cloudBrightness);
      colour.addAssign(lit.mul(transmittance).mul(float(1).sub(absorb)));
      transmittance.mulAssign(absorb);
    });
    const horizonFade = float(1).sub(smoothstep(SKY_CONFIG.cloudFadeDistance * 0.4, SKY_CONFIG.cloudFadeDistance, t0));
    const alpha = float(1).sub(transmittance).mul(horizonFade).mul(smoothstep(0.0, 0.08, dir.y));
    out.assign(vec4(colour.div(max(float(1).sub(transmittance), float(0.001))), alpha));
    return out;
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
