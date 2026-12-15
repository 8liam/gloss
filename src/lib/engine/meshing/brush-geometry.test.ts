import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { toSourceUnits } from '../../contracts';
import { brushGeometry } from './brush-geometry';

const triangles = (positions: ArrayLike<number>): Vector3[][] => {
  const tris: Vector3[][] = [];
  for (let i = 0; i < positions.length; i += 9) {
    tris.push([0, 3, 6].map((o) => new Vector3(positions[i + o], positions[i + o + 1], positions[i + o + 2])));
  }
  return tris;
};

describe('brushGeometry', () => {
  it('meshes an aabb as 12 outward-facing triangles in metres', () => {
    const g = brushGeometry({ kind: 'aabb', material: 'tile', solid: true, tags: [], min: [0, 0, 0], max: [toSourceUnits(2), toSourceUnits(1), toSourceUnits(4)] });
    const pos = g.getAttribute('position');
    expect(pos.count).toBe(36);
    g.computeBoundingBox();
    expect(g.boundingBox?.max.x).toBeCloseTo(2, 4);
    expect(g.boundingBox?.max.z).toBeCloseTo(4, 4);
    const centre = new Vector3(1, 0.5, 2);
    for (const [a, b, c] of triangles(pos.array)) {
      if (!a || !b || !c) continue;
      const n = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a));
      expect(n.dot(new Vector3().subVectors(a, centre))).toBeGreaterThan(0);
    }
  });

  it('builds the convex hull of a planes brush (unit cube from 6 planes)', () => {
    const s = toSourceUnits(1);
    const g = brushGeometry({
      kind: 'planes',
      material: 'glass',
      solid: true,
      tags: [],
      planes: [
        { normal: [1, 0, 0], dist: s },
        { normal: [-1, 0, 0], dist: 0 },
        { normal: [0, 1, 0], dist: s },
        { normal: [0, -1, 0], dist: 0 },
        { normal: [0, 0, 1], dist: s },
        { normal: [0, 0, -1], dist: 0 },
      ],
    });
    expect(g.getAttribute('position').count).toBe(36);
    g.computeBoundingBox();
    expect(g.boundingBox?.min.toArray().map((x) => Math.round(x * 1000) / 1000 + 0)).toEqual([0, 0, 0]);
    expect(g.boundingBox?.max.toArray().map((x) => Math.round(x * 1000) / 1000 + 0)).toEqual([1, 1, 1]);
  });

  it('meshes a wedge (5 planes) with 2 quads, 2 slopes and 2 triangles', () => {
    const h = Math.SQRT1_2;
    const g = brushGeometry({
      kind: 'planes',
      material: 'glossy-plastic',
      solid: true,
      tags: ['surf'],
      planes: [
        { normal: [-h, h, 0], dist: toSourceUnits(1) * h },
        { normal: [h, h, 0], dist: toSourceUnits(1) * h },
        { normal: [0, -1, 0], dist: 0 },
        { normal: [0, 0, -1], dist: 0 },
        { normal: [0, 0, 1], dist: toSourceUnits(2) },
      ],
    });
    // bottom quad (2 tris) + 2 slope quads (4) + 2 end triangles (2) = 8 tris.
    expect(g.getAttribute('position').count).toBe(24);
  });
});
