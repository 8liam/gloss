import type { MaterialId, Vec3Tuple } from '../../lib/contracts';
import { TC_RACK, TC_SLAB, TC_SURF } from './the-cloud.config';
import type { BrushInput, BrushOptions, LinePiece, SurfRampSpec } from './the-cloud.types';

/** Procedural builders for the Cloud's repeated structures. The run goes +X, Y is up. */

function common(material: MaterialId, options: BrushOptions): Pick<BrushInput, 'material' | 'solid' | 'tags' | 'id'> {
  return {
    material,
    solid: options.solid ?? true,
    tags: options.tags ?? [],
    ...(options.id ? { id: options.id } : {}),
  };
}

export function box(min: Vec3Tuple, max: Vec3Tuple, material: MaterialId, options: BrushOptions = {}): BrushInput {
  return { kind: 'aabb', min, max, ...common(material, options) };
}

/** A floor slab whose top sits at `topY`. */
export function slab(
  x: readonly [number, number],
  z: readonly [number, number],
  topY: number,
  material: MaterialId,
  options: BrushOptions = {},
): BrushInput {
  return box([x[0], topY - TC_SLAB, z[0]], [x[1], topY, z[1]], material, options);
}

/**
 * Surf ramp hanging off a deck edge, sloping sideways across the run, with the
 * fixture course's proven proportions. Side 1 faces -Z, side -1 faces +Z.
 */
export function surfRamp(spec: SurfRampSpec): BrushInput {
  const [ox, oy, oz] = TC_SURF.centreOffset;
  return {
    kind: 'obb',
    id: spec.id,
    center: [spec.deckEdgeX + ox, spec.deckY + oy, -spec.side * oz],
    halfExtents: [...TC_SURF.halfExtents],
    rotation: [-spec.side * TC_SURF.angle, 0, 0],
    material: spec.material ?? 'glass',
    solid: true,
    tags: ['surf', 'route'],
  };
}

/** Top Y of the floor a surf ramp lands on, and the X where it starts. */
export function rampLanding(spec: Pick<SurfRampSpec, 'deckEdgeX' | 'deckY'>): { readonly x: number; readonly y: number } {
  return { x: spec.deckEdgeX + TC_SURF.landingOffset[0], y: spec.deckY + TC_SURF.landingOffset[1] };
}

/**
 * A cloud puff: a solid cloud slab you stand on, wrapped in soft render-only
 * bulges so the silhouette reads as a cumulus, not a box.
 */
export function puff(id: string, x: readonly [number, number], z: readonly [number, number], topY: number, depth: number): BrushInput[] {
  const midX = (x[0] + x[1]) / 2;
  const midZ = (z[0] + z[1]) / 2;
  const w = x[1] - x[0];
  const d = z[1] - z[0];
  return [
    box([x[0], topY - depth, z[0]], [x[1], topY, z[1]], 'cloud', { id, tags: ['route'] }),
    box([x[0] - w * 0.08, topY - depth * 0.85, z[0] - d * 0.1], [midX, topY - depth * 0.2, z[1] + d * 0.1], 'cloud', { solid: false }),
    box([midX - w * 0.2, topY - depth * 1.1, midZ - d * 0.6], [x[1] + w * 0.08, topY - depth * 0.35, midZ + d * 0.6], 'cloud', {
      solid: false,
    }),
  ];
}

/**
 * A row of server racks standing along X on a floor: solid metal bodies with
 * render-only screen strips on the face toward the aisle.
 */
export function rackRow(idPrefix: string, x: readonly [number, number], z: readonly [number, number], floorY: number, height: number): BrushInput[] {
  const { length: rackLength, gap } = TC_RACK;
  const facesPlusZ = z[0] < 0;
  const faceZ = facesPlusZ ? z[1] : z[0];
  const out: BrushInput[] = [];
  for (let x0 = x[0], i = 0; x0 + rackLength <= x[1]; x0 += rackLength + gap, i++) {
    out.push(box([x0, floorY, z[0]], [x0 + rackLength, floorY + height, z[1]], 'metal', { id: `${idPrefix}-${i}`, tags: ['landmark'] }));
    out.push(
      box(
        [x0 + 16, floorY + 24, facesPlusZ ? faceZ : faceZ - 2],
        [x0 + rackLength - 16, floorY + height - 24, facesPlusZ ? faceZ + 2 : faceZ],
        'screen',
        { solid: false },
      ),
    );
  }
  return out;
}

/** A pillar of stacked glossy data blocks: render-only skyline for the server space. */
export function dataPillar(center: readonly [number, number], baseY: number, height: number, size: number): BrushInput[] {
  const [cx, cz] = center;
  const h = size / 2;
  return [
    box([cx - h, baseY, cz - h], [cx + h, baseY + height, cz + h], 'glossy-plastic', { solid: false, tags: ['landmark'] }),
    box([cx - h - 8, baseY + height, cz - h - 8], [cx + h + 8, baseY + height + 24, cz + h + 8], 'chrome', { solid: false }),
  ];
}

/**
 * Joins line pieces into one point list. A piece whose first point repeats
 * the previous piece's last point drops it; its hints move to that shared index.
 */
export function joinPieces(...pieces: LinePiece[]): LinePiece {
  const points: Vec3Tuple[] = [];
  const hints: LinePiece['hints'] = [];
  for (const piece of pieces) {
    const last = points[points.length - 1];
    const first = piece.points[0];
    const shared = last !== undefined && first !== undefined && last.every((v, i) => v === first[i]);
    const offset = shared ? points.length - 1 : points.length;
    points.push(...(shared ? piece.points.slice(1) : piece.points));
    for (const h of piece.hints) hints.push({ at: h.at + offset, action: h.action });
  }
  return { points, hints };
}
