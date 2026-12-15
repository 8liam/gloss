import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  Object3D,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toMetres, type Level, type LevelEntity, type MaterialId, type SimSnapshot } from '../../contracts';
import type { MaterialFactory } from '../materials/material-factory';
import { brushGeometry } from './brush-geometry';
import { LADDER_CONFIG, MESHING_CONFIG } from './meshing.config';
import { resolveProp } from '../../assets';
import { ENTITY_VISUALS, PRIMITIVE_DETAIL, PROP_LIBRARY, type PropPart } from './props.config';

/**
 * Called per chunk or instanced batch each frame with the squared distance from the camera
 * to the nearest point of the object's bounding sphere (0 inside it); decides detail.
 */
export type LodHook = (object: Object3D, distanceSq: number, lodDistance: number) => void;

/** Default LOD: far chunks stop casting shadows, far instanced decor is hidden. */
export const defaultLodHook: LodHook = (object, distanceSq, lodDistance) => {
  const far = distanceSq > lodDistance * lodDistance;
  if (object instanceof InstancedMesh) object.visible = !far;
  else object.castShadow = !far && object.userData['castsShadow'] === true;
};

export interface LevelVisuals {
  readonly root: Group;
  update(snapshot: SimSnapshot, alpha: number, cameraPosition: Vector3, lodDistance: number): void;
  dispose(): void;
}

const metresVec = (v: readonly [number, number, number]): Vector3 => new Vector3(toMetres(v[0]), toMetres(v[1]), toMetres(v[2]));

function primitiveGeometry(part: PropPart): BufferGeometry {
  const [a = 1, b = 1, c = 1] = part.size;
  const d = PRIMITIVE_DETAIL;
  switch (part.primitive) {
    case 'sphere':
      return new SphereGeometry(a, d.sphereW, d.sphereH);
    case 'cylinder':
      return new CylinderGeometry(a, a, b, d.radial, d.height);
    case 'cone':
      return new ConeGeometry(a, b, d.radial, d.height);
    case 'torus':
      return new TorusGeometry(a, b, d.torusTube, d.torusRadial);
    case 'box':
      return new BoxGeometry(a, b, c);
    case 'capsule':
      return new CapsuleGeometry(a, b, d.height * 4, d.radial);
  }
}

function partMatrix(part: PropPart, position: Vector3, yawDeg: number, scale: number, extra?: Euler): Matrix4 {
  const local = new Matrix4().compose(
    new Vector3(...part.offset),
    new Quaternion().setFromEuler(
      new Euler(...(part.rotation ?? [0, 0, 0]).map((deg) => MathUtils.degToRad(deg)) as [number, number, number]),
    ),
    new Vector3(1, 1, 1),
  );
  const rot = extra ?? new Euler(0, MathUtils.degToRad(yawDeg), 0);
  const world = new Matrix4().compose(position, new Quaternion().setFromEuler(rot), new Vector3(scale, scale, scale));
  return world.multiply(local);
}

interface InstanceRequest {
  readonly part: PropPart;
  readonly matrices: Matrix4[];
  readonly ids: string[];
}

/**
 * Group instance requests by part identity and XZ cell, so each part becomes one InstancedMesh
 * per chunk. Spatial chunks keep bounding spheres tight, so culling and LOD act on nearby
 * groups instead of a level-wide batch.
 */
class InstanceBatcher {
  private readonly batches = new Map<PropPart, Map<string, InstanceRequest>>();
  private readonly position = new Vector3();

  add(part: PropPart, matrix: Matrix4, id: string): void {
    this.position.setFromMatrixPosition(matrix);
    const size = MESHING_CONFIG.chunkSize;
    const cell = `${Math.floor(this.position.x / size)}:${Math.floor(this.position.z / size)}`;
    let cells = this.batches.get(part);
    if (!cells) {
      cells = new Map();
      this.batches.set(part, cells);
    }
    let batch = cells.get(cell);
    if (!batch) {
      batch = { part, matrices: [], ids: [] };
      cells.set(cell, batch);
    }
    batch.matrices.push(matrix);
    batch.ids.push(id);
  }

  build(factory: MaterialFactory, root: Group): { mesh: InstancedMesh; ids: string[]; matrices: Matrix4[] }[] {
    return [...this.batches.values()].flatMap((cells) => [...cells.values()]).map(({ part, matrices, ids }) => {
      const mesh = new InstancedMesh(primitiveGeometry(part), factory.getMaterial(part.material), matrices.length);
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = !(MESHING_CONFIG.noShadowMaterials as readonly MaterialId[]).includes(part.material);
      mesh.receiveShadow = true;
      mesh.name = `instanced/${part.primitive}/${part.material}`;
      root.add(mesh);
      return { mesh, ids, matrices };
    });
  }
}

/** Shared unit parts so all ladders batch into two InstancedMeshes; per-ladder size comes from the matrix. */
const LADDER_RAIL: PropPart = { primitive: 'cylinder', size: [LADDER_CONFIG.railRadius, 1], offset: [0, 0, 0], material: LADDER_CONFIG.railMaterial };
/** Unit-height upright cylinder; the instance matrix rotates it across the ladder and scales it to width. */
const LADDER_RUNG: PropPart = { primitive: 'cylinder', size: [LADDER_CONFIG.rungRadius, 1], offset: [0, 0, 0], material: LADDER_CONFIG.rungMaterial };

function railMatrix(position: Vector3, height: number): Matrix4 {
  return new Matrix4().compose(position, new Quaternion(), new Vector3(1, height, 1));
}

function entityParts(entity: LevelEntity): readonly PropPart[] {
  switch (entity.type) {
    case 'prop':
      return PROP_LIBRARY[resolveProp(entity.propId).id];
    case 'checkpoint':
      return [ENTITY_VISUALS.checkpoint];
    case 'orb-pickup':
    case 'orb-dropoff':
      return [ENTITY_VISUALS.orb];
    case 'fish':
    case 'gadget':
    case 'wallpaper':
      return [ENTITY_VISUALS.collectible];
    case 'npc':
      return [ENTITY_VISUALS.npc];
    case 'spawn':
    case 'flattener':
    case 'sound':
    case 'water':
    case 'interact':
      return [];
  }
}

function entityYaw(entity: LevelEntity): number {
  return 'yaw' in entity ? entity.yaw : 0;
}

/** Turn level data into render meshes: chunked merged brushes, instanced ladders, props and markers. */
export function buildLevelVisuals(level: Level, factory: MaterialFactory, lodHook: LodHook = defaultLodHook): LevelVisuals {
  const root = new Group();
  root.name = `level/${level.id}`;

  // Brushes: merge per material per XZ chunk.
  const chunks = new Map<string, { material: MaterialId; geometries: BufferGeometry[] }>();
  for (const brush of level.brushes) {
    const geometry = brushGeometry(brush);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (!box) continue;
    const c = box.getCenter(new Vector3());
    const key = `${brush.material}:${Math.floor(c.x / MESHING_CONFIG.chunkSize)}:${Math.floor(c.z / MESHING_CONFIG.chunkSize)}`;
    const entry = chunks.get(key) ?? { material: brush.material, geometries: [] };
    entry.geometries.push(geometry);
    chunks.set(key, entry);
  }
  const chunkMeshes: Mesh[] = [];
  for (const [key, { material, geometries }] of chunks) {
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((g) => g.dispose());
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new Mesh(merged, factory.getMaterial(material));
    const casts = !(MESHING_CONFIG.noShadowMaterials as readonly MaterialId[]).includes(material);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    mesh.userData['castsShadow'] = casts;
    mesh.name = `chunk/${key}`;
    root.add(mesh);
    chunkMeshes.push(mesh);
  }

  // Instanced: ladders, props and markers.
  const batcher = new InstanceBatcher();
  level.ladders.forEach((ladder, i) => {
    const min = metresVec(ladder.min);
    const max = metresVec(ladder.max);
    const center = min.clone().add(max).multiplyScalar(0.5);
    const height = max.y - min.y;
    const facing = new Vector3(ladder.facing[0], 0, ladder.facing[2]).normalize();
    const across = new Vector3(-facing.z, 0, facing.x);
    const width = Math.abs(across.x) * (max.x - min.x) + Math.abs(across.z) * (max.z - min.z);
    const id = ladder.id ?? `ladder-${i}`;
    for (const side of [-0.5, 0.5]) {
      batcher.add(LADDER_RAIL, railMatrix(center.clone().addScaledVector(across, side * width), height), id);
    }
    const rungRot = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), across);
    for (let y = min.y + LADDER_CONFIG.rungSpacing; y < max.y; y += LADDER_CONFIG.rungSpacing) {
      batcher.add(LADDER_RUNG, new Matrix4().compose(new Vector3(center.x, y, center.z), rungRot, new Vector3(1, width, 1)), id);
    }
  });
  for (const entity of level.entities) {
    const position = metresVec(entity.position);
    const scale = entity.type === 'prop' ? entity.scale : 1;
    const rotation =
      entity.type === 'prop'
        ? new Euler(...entity.rotation.map((deg) => MathUtils.degToRad(deg)) as [number, number, number], 'YXZ')
        : undefined;
    for (const part of entityParts(entity)) {
      batcher.add(part, partMatrix(part, position, entityYaw(entity), scale, rotation), entity.id);
    }
  }
  const batches = batcher.build(factory, root);

  // Flatteners are dynamic: one instanced mesh sized to the level's flattener count.
  const flattenerCount = level.entities.filter((e) => e.type === 'flattener').length;
  const flatPart = ENTITY_VISUALS.flattener;
  const flatteners = new InstancedMesh(primitiveGeometry(flatPart), factory.getMaterial(flatPart.material), Math.max(1, flattenerCount));
  flatteners.count = 0;
  flatteners.frustumCulled = false;
  flatteners.castShadow = true;
  root.add(flatteners);

  // Route ghosts: at most one per route plays at a time.
  const ghostPart = ENTITY_VISUALS.ghost;
  const ghostCapacity = Math.max(1, level.routes.length);
  const ghosts = new InstancedMesh(primitiveGeometry(ghostPart), factory.getMaterial(ghostPart.material), ghostCapacity);
  ghosts.count = 0;
  ghosts.frustumCulled = false;
  root.add(ghosts);

  const hidden = new Matrix4().makeScale(0, 0, 0);
  const tmp = new Matrix4();
  const tmpPos = new Vector3();
  let lastCollected: ReadonlySet<string> | null = null;
  let lastCollectedSize = -1;
  let lastArea: string | null = null;

  /** Squared distance from the camera to the sphere's surface, 0 inside. */
  const edgeDistanceSq = (center: Vector3, radius: number, cameraPosition: Vector3): number => {
    const d = Math.max(0, center.distanceTo(cameraPosition) - radius);
    return d * d;
  };

  return {
    root,
    update(snapshot, alpha, cameraPosition, lodDistance) {
      const collected = snapshot.collected;
      if (collected !== lastCollected || collected.size !== lastCollectedSize || snapshot.area !== lastArea) {
        lastCollected = collected;
        lastCollectedSize = collected.size;
        lastArea = snapshot.area;
        for (const { mesh, ids, matrices } of batches) {
          for (let i = 0; i < ids.length; i++) {
            const id = ids[i];
            mesh.setMatrixAt(i, id !== undefined && collected.has(id) ? hidden : (matrices[i] ?? hidden));
          }
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
      const live = snapshot.flatteners;
      flatteners.count = Math.min(live.length, flattenerCount);
      for (let i = 0; i < flatteners.count; i++) {
        const f = live[i];
        if (!f) continue;
        tmpPos.set(
          toMetres(MathUtils.lerp(f.prevPosition[0], f.position[0], alpha)),
          toMetres(MathUtils.lerp(f.prevPosition[1], f.position[1], alpha)) + flatPart.offset[1],
          toMetres(MathUtils.lerp(f.prevPosition[2], f.position[2], alpha)),
        );
        flatteners.setMatrixAt(i, tmp.makeTranslation(tmpPos));
      }
      flatteners.instanceMatrix.needsUpdate = flatteners.count > 0;

      const liveGhosts = snapshot.ghosts;
      ghosts.count = Math.min(liveGhosts.length, ghostCapacity);
      for (let i = 0; i < ghosts.count; i++) {
        const g = liveGhosts[i];
        if (!g) continue;
        tmpPos.set(
          toMetres(MathUtils.lerp(g.prevPosition[0], g.position[0], alpha)),
          toMetres(MathUtils.lerp(g.prevPosition[1], g.position[1], alpha)) + ghostPart.offset[1],
          toMetres(MathUtils.lerp(g.prevPosition[2], g.position[2], alpha)),
        );
        ghosts.setMatrixAt(i, tmp.makeTranslation(tmpPos));
      }
      ghosts.instanceMatrix.needsUpdate = ghosts.count > 0;

      for (const mesh of chunkMeshes) {
        const sphere = mesh.geometry.boundingSphere;
        if (sphere) lodHook(mesh, edgeDistanceSq(sphere.center, sphere.radius, cameraPosition), lodDistance);
      }
      for (const { mesh } of batches) {
        const sphere = mesh.boundingSphere;
        if (sphere && mesh.count > 0) lodHook(mesh, edgeDistanceSq(sphere.center, sphere.radius, cameraPosition), lodDistance);
      }
    },
    dispose() {
      root.traverse((o) => {
        // InstancedMesh extends Mesh: release its instance buffers as well as the geometry.
        if (o instanceof InstancedMesh) o.dispose();
        if (o instanceof Mesh) o.geometry.dispose();
      });
      root.removeFromParent();
    },
  };
}
