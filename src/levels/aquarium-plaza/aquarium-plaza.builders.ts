import { AP_BUILD } from './aquarium-plaza.config';
import type { BoxSpec, BrushInput, LadderInput, LadderTowerSpec, MaterialId, SurfRampSpec, V3 } from './aquarium-plaza.types';

/**
 * Procedural builders for the plaza's repeated structures: glass surf
 * slides, fish tanks, tube tunnels, ladder towers, walkable ramps. Source units, Y-up.
 */

const DEG = Math.PI / 180;

export function box(spec: BoxSpec): BrushInput {
  return {
    kind: 'aabb',
    ...(spec.id ? { id: spec.id } : {}),
    min: spec.min,
    max: spec.max,
    material: spec.material,
    solid: spec.solid ?? true,
    tags: [...(spec.tags ?? [])],
  };
}

/** Render-only box (decor). */
export function decor(spec: Omit<BoxSpec, 'solid'>): BrushInput {
  return box({ ...spec, solid: false });
}

/**
 * Surf ramp as an oriented box. The top edge runs along the travel axis at
 * `top`; the face falls away toward `face` at `angle` degrees.
 */
export function surfRamp(spec: SurfRampSpec): BrushInput {
  const a = spec.angle * DEG;
  const [lateral, yTop] = spec.top;
  const mid = (spec.span[0] + spec.span[1]) / 2;
  const half = Math.abs(spec.span[1] - spec.span[0]) / 2;
  const t = AP_BUILD.rampThickness;
  // Down-slope direction and face normal in (lateral, y) terms.
  const dLat = spec.face * Math.cos(a);
  const dY = -Math.sin(a);
  const nLat = spec.face * Math.sin(a);
  const nY = Math.cos(a);
  const cLat = lateral + (spec.slope / 2) * dLat - (t / 2) * nLat;
  const cY = yTop + (spec.slope / 2) * dY - (t / 2) * nY;
  const tilt = spec.face * spec.angle;
  const center: V3 = spec.axis === 'x' ? [mid, cY, cLat] : [cLat, cY, mid];
  const rotation: V3 = spec.axis === 'x' ? [tilt, 0, 0] : [tilt, 90, 0];
  return {
    kind: 'obb',
    id: spec.id,
    center,
    halfExtents: [half, t / 2, spec.slope / 2],
    rotation,
    material: spec.material ?? 'glass',
    solid: true,
    tags: ['surf', ...(spec.tags ?? [])],
  };
}

/** Height of a ramp's face at a lateral coordinate (for placing splines and ledges). */
export function rampSurfaceY(spec: Pick<SurfRampSpec, 'top' | 'face' | 'angle'>, lateral: number): number {
  const [topLat, yTop] = spec.top;
  return yTop - Math.tan(spec.angle * DEG) * (lateral - topLat) * spec.face;
}

/**
 * Glass V-trough: two surf faces meeting in a horizontal crease. Whichever
 * way the rider leans, a face catches them, so this slide cannot be failed.
 */
export function vTrough(id: string, span: readonly [number, number], creaseZ: number, creaseY: number, halfWidth: number, angle: number): BrushInput[] {
  const a = angle * DEG;
  const rise = halfWidth * Math.tan(a);
  const slope = halfWidth / Math.cos(a) + AP_BUILD.troughOverlap;
  return [
    surfRamp({ id: `${id}-south`, axis: 'x', span, top: [creaseZ + halfWidth, creaseY + rise], face: -1, angle, slope, tags: ['route'] }),
    surfRamp({ id: `${id}-north`, axis: 'x', span, top: [creaseZ - halfWidth, creaseY + rise], face: 1, angle, slope, tags: ['route'] }),
  ];
}

/**
 * A fish tank: glass shell with a frame. The tank is one solid glass block
 * (the player never swims); the water and fish are drawn inside by the renderer.
 */
export function tank(id: string, min: V3, max: V3, tags: readonly string[] = []): BrushInput[] {
  const f = AP_BUILD.tankFrame;
  return [
    box({ id, min, max, material: 'glass', tags: ['tank', ...tags] }),
    decor({ id: `${id}-cap`, min: [min[0] - f, max[1], min[2] - f], max: [max[0] + f, max[1] + f, max[2] + f], material: 'chrome' }),
    decor({ id: `${id}-plinth`, min: [min[0] - f, min[1], min[2] - f], max: [max[0] + f, min[1] + f * 2, max[2] + f], material: 'chrome' }),
  ];
}

/** A tank that Clarity flattened: same footprint, now a solid tile block. */
export function flatTank(id: string, min: V3, max: V3): BrushInput {
  return box({ id, min, max, material: 'tile', tags: ['flat-tank'] });
}

/** Glass tube tunnel along X: floor, two glass walls and a glass roof. */
export function tubeX(id: string, x: readonly [number, number], zCentre: number, floorY: number, halfWidth: number, height: number): BrushInput[] {
  const t = AP_BUILD.wallThickness;
  const [x0, x1] = x;
  return [
    box({ id: `${id}-floor`, min: [x0, floorY - t, zCentre - halfWidth], max: [x1, floorY, zCentre + halfWidth], material: 'glass', tags: ['route'] }),
    box({ id: `${id}-wall-n`, min: [x0, floorY, zCentre - halfWidth - t], max: [x1, floorY + height, zCentre - halfWidth], material: 'glass' }),
    box({ id: `${id}-wall-s`, min: [x0, floorY, zCentre + halfWidth], max: [x1, floorY + height, zCentre + halfWidth + t], material: 'glass' }),
    box({ id: `${id}-roof`, min: [x0, floorY + height, zCentre - halfWidth - t], max: [x1, floorY + height + t, zCentre + halfWidth + t], material: 'glass' }),
  ];
}

const FACES = {
  '+x': [1, 0, 0],
  '-x': [-1, 0, 0],
  '+z': [0, 0, 1],
  '-z': [0, 0, -1],
} as const satisfies Record<LadderTowerSpec['ladderFace'], V3>;

/**
 * Solid tower with a ladder flush on one face. The ladder volume is thin and
 * runs above the top so the climb ends with the hull over the edge.
 */
export function ladderTower(spec: LadderTowerSpec): { brushes: BrushInput[]; ladder: LadderInput } {
  const { min, max } = spec;
  const d = AP_BUILD.ladderDepth;
  const w = AP_BUILD.ladderHalfWidth;
  const top = max[1] + AP_BUILD.ladderOvershoot;
  const cx = (min[0] + max[0]) / 2;
  const cz = (min[2] + max[2]) / 2;
  const facing = FACES[spec.ladderFace];
  let lmin: V3;
  let lmax: V3;
  switch (spec.ladderFace) {
    case '+x':
      lmin = [max[0], min[1], cz - w];
      lmax = [max[0] + d, top, cz + w];
      break;
    case '-x':
      lmin = [min[0] - d, min[1], cz - w];
      lmax = [min[0], top, cz + w];
      break;
    case '+z':
      lmin = [cx - w, min[1], max[2]];
      lmax = [cx + w, top, max[2] + d];
      break;
    case '-z':
      lmin = [cx - w, min[1], min[2] - d];
      lmax = [cx + w, top, min[2]];
      break;
  }
  return {
    brushes: [box({ id: spec.id, min, max, material: spec.material, tags: ['tower'] })],
    ladder: { id: `${spec.id}-ladder`, min: lmin, max: lmax, facing: [...facing] },
  };
}

/**
 * Walkable ramp rising along +X from (x0, y0) to (x1, y1). Keep it under 45
 * degrees so it stays standable; unlike stairs, hops land on it cleanly.
 */
export function wedgeX(id: string, x: readonly [number, number], z: readonly [number, number], y: readonly [number, number], material: MaterialId): BrushInput {
  const dx = x[1] - x[0];
  const dy = y[1] - y[0];
  const length = Math.hypot(dx, dy);
  const theta = Math.atan2(dy, dx);
  const t = AP_BUILD.wedgeThickness;
  return {
    kind: 'obb',
    id,
    center: [(x[0] + x[1]) / 2 + (t / 2) * Math.sin(theta), (y[0] + y[1]) / 2 - (t / 2) * Math.cos(theta), (z[0] + z[1]) / 2],
    halfExtents: [length / 2, t / 2, (z[1] - z[0]) / 2],
    rotation: [0, 0, theta / DEG],
    material,
    solid: true,
    tags: [],
  };
}
