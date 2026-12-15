import {
  abs,
  cameraPosition,
  float,
  floor,
  fract,
  hash,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalize,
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
      // Planks run along u, laid side by side along v, with staggered end joints.
      const w = PATTERN_CONFIG.wood;
      const rowCoord = st.y.div(w.plankWidth);
      const row = floor(rowCoord).add(w.hashOffset);
      const along = st.x.div(w.plankLength).add(hash(row));
      const plank = hash(floor(along).add(w.hashOffset).mul(w.plankStride).add(row));
      const fy = fract(rowCoord);
      const fx = fract(along);
      const sideSeam = one.sub(smoothstep(0, w.seamWidth, fy.min(one.sub(fy))));
      const endSeam = one.sub(smoothstep(0, w.endSeamWidth, fx.min(one.sub(fx))));
      const seam = sideSeam.max(endSeam);
      const grain = mx_noise_float(vec3(st.x.mul(w.grainAlong), st.y.mul(w.grainAcross), plank.mul(w.plankStride))).mul(0.5).add(0.5);
      const tone = mix(base, accent, plank.mul(w.toneVariance).add(grain.mul(w.grainAmount)).clamp(0, 1));
      return { color: mix(tone, accent.mul(w.seamShade), seam), roughness: one.add(seam.mul(w.seamRoughness)), emissive: none };
    }
    case 'screen': {
      const s = PATTERN_CONFIG.screen;
      const scan = sin(st.y.mul(Math.PI)).mul(0.5).add(0.5).pow(s.scanPower);
      const sweep = fract(uv().y.mul(s.sweepScale).sub(time.mul(s.sweepSpeed)));
      const glow = mix(base, accent, scan.mul(s.scanAmount).add(sweep.mul(s.sweepAmount)));
      return { color: glow, roughness: one, emissive: glow.mul(scan.mul(s.scanAmount).add(1 - s.scanAmount)) };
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
    case 'glass': {
      // Aero gloss sweep: a wide soft band and a thin bright one running diagonally across
      // panes. Part of the coordinate follows the view direction, so the sweep slides as you move.
      const g = PATTERN_CONFIG.glass;
      const view = normalize(positionWorld.sub(cameraPosition));
      const coord = positionWorld.x.add(positionWorld.z).add(positionWorld.y.mul(g.slope)).div(g.period)
        .add(view.x.add(view.z).mul(g.parallax)).mul(scale);
      const offset = abs(fract(coord).sub(0.5));
      const soft = one.sub(smoothstep(0, g.softWidth, offset));
      const sharp = one.sub(smoothstep(0, g.sharpWidth, abs(offset.sub(g.sharpOffset))));
      const sweep = soft.mul(g.softIntensity).add(sharp.mul(g.sharpIntensity));
      return { color: base, roughness: one, emissive: vec3(1, 1, 1).mul(sweep) };
    }
    case 'none':
      return { color: base, roughness: one, emissive: none };
  }
}
