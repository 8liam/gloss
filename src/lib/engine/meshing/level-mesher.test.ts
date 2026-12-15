import { describe, expect, it } from 'vitest';
import { BufferGeometry, InstancedMesh, Mesh, MeshBasicMaterial, Vector3 } from 'three/webgpu';
import { LevelSchema } from '../../contracts';
import { DEV_SANDBOX_LEVEL } from '../../../levels/dev-sandbox/dev-sandbox.level';
import { createFakeSim } from '../../../levels/dev-sandbox/fake-sim';
import type { MaterialFactory } from '../materials/material-factory';
import { buildLevelVisuals } from './level-mesher';

const stubFactory = (): MaterialFactory => {
  const material = new MeshBasicMaterial();
  return {
    getMaterial: () => material,
    setGlossBlend: () => undefined,
    setQuality: () => undefined,
    setCausticVolumes: () => undefined,
    dispose: () => material.dispose(),
  };
};

/** Every geometry and InstancedMesh under the root, each with a flag set by its dispose event. */
function trackDisposal(visuals: ReturnType<typeof buildLevelVisuals>): { total: number; disposed: () => number } {
  const flags: boolean[] = [];
  const flag = (): (() => void) => {
    const i = flags.push(false) - 1;
    return () => {
      flags[i] = true;
    };
  };
  visuals.root.traverse((o) => {
    if (o instanceof InstancedMesh) o.addEventListener('dispose', flag());
    if (o instanceof Mesh) {
      const geometry: BufferGeometry = o.geometry;
      geometry.addEventListener('dispose', flag());
    }
  });
  return { total: flags.length, disposed: () => flags.filter(Boolean).length };
}

describe('buildLevelVisuals', () => {
  it('releases every geometry and InstancedMesh on dispose, across repeated loads', () => {
    const level = LevelSchema.parse(DEV_SANDBOX_LEVEL);
    for (let load = 0; load < 2; load++) {
      const visuals = buildLevelVisuals(level, stubFactory());
      const tracked = trackDisposal(visuals);
      expect(tracked.total).toBeGreaterThan(10);
      visuals.dispose();
      expect(tracked.disposed()).toBe(tracked.total);
      expect(visuals.root.parent).toBeNull();
    }
  });

  it('chunks instanced batches so no batch spans the whole level', () => {
    const level = LevelSchema.parse(DEV_SANDBOX_LEVEL);
    const visuals = buildLevelVisuals(level, stubFactory());
    const radii: number[] = [];
    visuals.root.traverse((o) => {
      if (o instanceof InstancedMesh && o.frustumCulled && o.boundingSphere) radii.push(o.boundingSphere.radius);
    });
    expect(radii.length).toBeGreaterThan(0);
    // A 48 m cell's half-diagonal is ~34 m; props poke out a little.
    for (const r of radii) expect(r).toBeLessThan(60);
    visuals.dispose();
  });

  it('keeps a near prop batch visible at potato LOD distance', () => {
    const level = LevelSchema.parse(DEV_SANDBOX_LEVEL);
    const visuals = buildLevelVisuals(level, stubFactory());
    const found: InstancedMesh[] = [];
    visuals.root.traverse((o) => {
      if (o instanceof InstancedMesh && o.frustumCulled && o.boundingSphere) found.push(o);
    });
    const mesh = found[0];
    if (!mesh) throw new Error('no instanced batch');
    const sphere = mesh.boundingSphere;
    if (!sphere) throw new Error('no bounds');
    // Camera just outside the batch's bounds, 59 m from its centre plus radius: still within 60 m.
    const camera = sphere.center.clone().add(new Vector3(sphere.radius + 59, 0, 0));
    const { snapshot } = createFakeSim(level, false).step(0);
    visuals.update(snapshot, 1, camera, 60);
    expect(mesh.visible).toBe(true);
    visuals.dispose();
  });
});
