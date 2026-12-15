import {
  abs,
  float,
  fract,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  positionWorld,
  sin,
  smoothstep,
  time,
  uv,
  vec3,
} from 'three/tsl';
import type { SurfacePattern } from './materials.config';
import type { FloatNode, Vec3Node } from './materials.types';
import { PATTERN_CONFIG } from './surface-patterns.config';

export interface PatternResult {
  readonly color: Vec3Node;
  /** Multiplies base roughness. */
  readonly roughness: FloatNode;
  /** Adds to emissive (screen glow). */
  readonly emissive: Vec3Node;
}

/** Procedural detail per pattern. UVs are metres (box-projected by the mesher). */
export function surfacePattern(pattern: SurfacePattern, base: Vec3Node, accent: Vec3Node, scale: number): PatternResult {
  const one = float(1);
  const none = vec3(0, 0, 0);
  const p = positionWorld.mul(scale);
  const st = uv().mul(scale);
  switch (pattern) {
    case 'tile': {
      const f = fract(st);
      const edge = f.min(one.sub(f));
      const grout = one.sub(smoothstep(0, PATTERN_CONFIG.tile.groutWidth, edge.x.min(edge.y)));
      return { color: mix(base, accent, grout), roughness: mix(one, float(PATTERN_CONFIG.tile.groutRoughness), grout), emissive: none };
    }
    case 'grass': {
      const n = mx_fractal_noise_float(p.mul(PATTERN_CONFIG.grass.noiseScale), 3).mul(0.5).add(0.5);
      const blades = abs(sin(p.x.mul(PATTERN_CONFIG.grass.bladeFreq).add(n.mul(6)))).pow(4);
      return { color: mix(base, accent, n.mul(0.7).add(blades.mul(0.25)).clamp(0, 1)), roughness: one, emissive: none };
    }
    case 'sand': {
      const n = mx_noise_float(p.mul(PATTERN_CONFIG.sand.speckleScale)).mul(0.5).add(0.5);
      const dunes = mx_fractal_noise_float(p.mul(0.3), 2).mul(0.5).add(0.5);
      return { color: mix(base, accent, n.mul(0.35).add(dunes.mul(0.4))), roughness: one, emissive: none };
    }
    case 'concrete': {
      const n = mx_fractal_noise_float(p, 3).mul(0.5).add(0.5);
      return { color: mix(base, accent, n.mul(0.6)), roughness: one.add(n.mul(0.1)), emissive: none };
    }
    case 'wood': {
      const n = mx_noise_float(p.mul(0.5));
      const grain = abs(sin(st.x.mul(PATTERN_CONFIG.wood.grainFreq).add(n.mul(4)))).pow(0.6);
      return { color: mix(accent, base, grain), roughness: one, emissive: none };
    }
    case 'screen': {
      const scan = sin(st.y.mul(Math.PI)).mul(0.5).add(0.5).pow(PATTERN_CONFIG.screen.scanPower);
      const sweep = fract(uv().y.mul(0.4).sub(time.mul(PATTERN_CONFIG.screen.sweepSpeed)));
      const glow = mix(base, accent, scan.mul(0.6).add(sweep.mul(0.4)));
      return { color: glow, roughness: one, emissive: glow.mul(scan.mul(0.5).add(0.5)) };
    }
    case 'foliage': {
      const n = mx_fractal_noise_float(p, 2).mul(0.5).add(0.5);
      return { color: mix(base, accent, n), roughness: one, emissive: none };
    }
    case 'brushed': {
      const streak = mx_noise_float(vec3(st.x.mul(PATTERN_CONFIG.brushed.streakStretch), st.y, 0)).mul(0.5).add(0.5);
      return { color: base, roughness: one.add(streak.mul(PATTERN_CONFIG.brushed.roughnessVariance)), emissive: none };
    }
    case 'water': {
      const n = mx_noise_float(vec3(p.x, p.z, time.mul(PATTERN_CONFIG.water.flowSpeed))).mul(0.5).add(0.5);
      return { color: mix(base, accent, n.pow(3).mul(0.35)), roughness: one, emissive: none };
    }
    case 'none':
      return { color: base, roughness: one, emissive: none };
  }
}
