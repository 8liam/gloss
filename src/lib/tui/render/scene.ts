import type { Level, MaterialId } from '../../contracts';
import { MATERIAL_PARAMS } from '../../engine/materials/materials.config';
import { brushFaces } from './brush-faces';
import { blue, green, red } from './color';
import { MATERIAL_LOOKS } from './render.config';
import type { BrushFace, Scene, SceneFace, SpriteKind, Vec3 } from './render.types';

function toSceneFace(face: BrushFace, material: MaterialId): SceneFace | null {
  const count = face.verts.length;
  if (count < 3) return null;
  const verts = new Float64Array(count * 3);
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let yMin = Infinity;
  let yMax = -Infinity;
  face.verts.forEach((v, i) => {
    verts[i * 3] = v[0];
    verts[i * 3 + 1] = v[1];
    verts[i * 3 + 2] = v[2];
    cx += v[0] / count;
    cy += v[1] / count;
    cz += v[2] / count;
    yMin = Math.min(yMin, v[1]);
    yMax = Math.max(yMax, v[1]);
  });
  let radius = 0;
  for (const v of face.verts) radius = Math.max(radius, Math.hypot(v[0] - cx, v[1] - cy, v[2] - cz));
  const color = MATERIAL_PARAMS[material].color;
  return {
    verts,
    count,
    nx: face.normal[0],
    ny: face.normal[1],
    nz: face.normal[2],
    material,
    translucent: MATERIAL_LOOKS[material].opacity < 1,
    r: red(color) / 255,
    g: green(color) / 255,
    b: blue(color) / 255,
    yMin,
    yMax,
    cx,
    cy,
    cz,
    radius,
  };
}

/** A horizontal quad facing up, for a water entity's surface. */
function waterFace(center: readonly [number, number, number], size: readonly [number, number]): BrushFace {
  const [x, y, z] = center;
  const hx = size[0] / 2;
  const hz = size[1] / 2;
  const verts: Vec3[] = [
    [x - hx, y, z - hz],
    [x - hx, y, z + hz],
    [x + hx, y, z + hz],
    [x + hx, y, z - hz],
  ];
  return { verts, normal: [0, 1, 0] };
}

const STATIC_KINDS: Partial<Record<Level['entities'][number]['type'], SpriteKind>> = {
  npc: 'npc',
  'orb-pickup': 'orb',
  'orb-dropoff': 'dropoff',
  fish: 'fish',
  gadget: 'gadget',
  wallpaper: 'wallpaper',
};

/** Convert a level into faces and static sprites once per area. */
export function buildScene(level: Level): Scene {
  const opaque: SceneFace[] = [];
  const translucent: SceneFace[] = [];
  const push = (face: SceneFace | null): void => {
    if (!face) return;
    (face.translucent ? translucent : opaque).push(face);
  };
  for (const brush of level.brushes) {
    for (const face of brushFaces(brush)) push(toSceneFace(face, brush.material));
  }
  for (const entity of level.entities) {
    if (entity.type === 'water') push(toSceneFace(waterFace(entity.position, entity.size), 'water'));
  }
  const statics: Scene['statics'][number][] = [];
  for (const entity of level.entities) {
    const kind = STATIC_KINDS[entity.type];
    if (!kind) continue;
    const [x, y, z] = entity.position;
    statics.push({
      id: entity.id,
      kind,
      x,
      y,
      z,
      entityType: entity.type,
      ...(entity.type === 'npc' ? { character: entity.characterId } : {}),
    });
  }
  return { sky: level.sky, opaque, translucent, statics };
}
