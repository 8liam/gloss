import { Euler, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { LevelSchema } from '../../../src/lib/contracts';
import { brushFaces, obbMatrix } from '../../../src/lib/tui/render/brush-faces';
import { ALL_GLOSSY } from '../../../src/lib/tui/render/gloss-sampler';
import { SoftwareRenderer } from '../../../src/lib/tui/render/renderer';
import type { RenderInput } from '../../../src/lib/tui/render/render.types';
import { buildScene } from '../../../src/lib/tui/render/scene';

const SIZE = 100;

/** One box straight ahead of a camera at the origin looking down -Z with a 90 degree FOV. */
function boxLevel(material: 'concrete' | 'glass' = 'concrete'): ReturnType<typeof LevelSchema.parse> {
  return LevelSchema.parse({
    formatVersion: 1,
    id: 'lagoon-key',
    name: 'Box',
    sky: 'noon-bay',
    brushes: [{ kind: 'aabb', min: [-50, -50, -300], max: [50, 50, -200], material }],
    entities: [{ type: 'spawn', id: 'spawn', position: [0, 0, 0], yaw: 0 }],
    splines: [{ id: 'line', points: [[0, 0, 0], [0, 0, -100]] }],
    routes: [{ id: 'fast', kind: 'fast-line', splineId: 'line', parSeconds: 10 }],
    glossField: { resolution: 16, boundsMin: [-100, -400], boundsMax: [100, 100], initial: 'glossy' },
    killPlaneY: -1000,
  });
}

function input(overrides: Partial<RenderInput> = {}): RenderInput {
  return {
    camera: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 90 },
    gloss: ALL_GLOSSY,
    sprites: [],
    speedFactor: 0,
    strikes: 0,
    time: 0,
    reducedMotion: true,
    ...overrides,
  };
}

describe('software renderer', () => {
  it('projects a box ahead of the camera to the expected pixels and depth', () => {
    const renderer = new SoftwareRenderer();
    const scene = buildScene(boxLevel());
    renderer.setScene(scene);
    renderer.render(input(), SIZE, SIZE);
    const { faceId, depth } = renderer.raster;
    const at = (x: number, y: number): number => y * SIZE + x;
    // focal = 50 / tan(45deg) = 50 px; the front face spans +-50u at 200u: +-12.5 px around the centre.
    const centre = faceId[at(50, 50)] ?? -1;
    expect(centre).toBeGreaterThanOrEqual(0);
    const front = scene.opaque[centre];
    expect(front?.nz).toBeCloseTo(1);
    expect(depth[at(50, 50)]).toBeCloseTo(1 / 200, 6);
    for (const x of [37, 61]) expect(faceId[at(x, 50)]).toBe(centre);
    for (const x of [36, 62]) expect(faceId[at(x, 50)]).toBe(-1);
    for (const y of [37, 61]) expect(faceId[at(50, y)]).toBe(centre);
    for (const y of [36, 62]) expect(faceId[at(50, y)]).toBe(-1);
  });

  it('turns with yaw: the box leaves the view when the camera faces away', () => {
    const renderer = new SoftwareRenderer();
    renderer.setScene(buildScene(boxLevel()));
    renderer.render(input({ camera: { x: 0, y: 0, z: 0, yaw: 180, pitch: 0, fov: 90 } }), SIZE, SIZE);
    expect(renderer.raster.faceId.every((id) => id === -1)).toBe(true);
  });

  it('clips faces that cross the near plane instead of drawing them inverted', () => {
    const renderer = new SoftwareRenderer();
    const level = boxLevel();
    // A wide floor under the eye that runs behind the camera.
    renderer.setScene(buildScene({ ...level, brushes: [{ kind: 'aabb', min: [-5000, -60, -1000], max: [5000, -50, 500], material: 'concrete', solid: true, tags: [] }] }));
    renderer.render(input(), SIZE, SIZE);
    const row = (y: number): number[] => Array.from(renderer.raster.faceId.slice(y * SIZE, (y + 1) * SIZE));
    // The far edge (1000u away, 50u down) projects to row 52.5: everything below is floor, above is sky.
    for (const y of [53, 70, 99]) expect(row(y).every((id) => id >= 0)).toBe(true);
    for (const y of [0, 30, 49]) expect(row(y).every((id) => id === -1)).toBe(true);
  });

  it('draws flat ground greyscale with outlines and glossy ground in colour', () => {
    const renderer = new SoftwareRenderer();
    renderer.setScene(buildScene(boxLevel()));
    const glossy = Array.from(renderer.render(input(), SIZE, SIZE));
    const flat = Array.from(renderer.render(input({ gloss: { sample: () => 0 } }), SIZE, SIZE));
    const saturation = (c: number): number => Math.max((c >> 16) & 255, (c >> 8) & 255, c & 255) - Math.min((c >> 16) & 255, (c >> 8) & 255, c & 255);
    const centre = 50 * SIZE + 50;
    expect(saturation(flat[centre] ?? 0)).toBeLessThan(saturation(glossy[centre] ?? 0) + 1);
    const outline = flat[50 * SIZE + 37] ?? 0;
    expect((outline >> 16) & 255).toBeLessThan(80);
  });

  it('reads OBB rotations like three in YXZ order', () => {
    const rotation: [number, number, number] = [20, 35, -15];
    const m = obbMatrix(rotation);
    const q = new Quaternion().setFromEuler(new Euler((20 * Math.PI) / 180, (35 * Math.PI) / 180, (-15 * Math.PI) / 180, 'YXZ'));
    for (const axis of [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]) {
      const expected = axis.clone().applyQuaternion(q);
      const got = [
        m[0] * axis.x + m[1] * axis.y + m[2] * axis.z,
        m[3] * axis.x + m[4] * axis.y + m[5] * axis.z,
        m[6] * axis.x + m[7] * axis.y + m[8] * axis.z,
      ];
      expect(got[0]).toBeCloseTo(expected.x, 9);
      expect(got[1]).toBeCloseTo(expected.y, 9);
      expect(got[2]).toBeCloseTo(expected.z, 9);
    }
  });

  it('builds a closed hull for a plane brush', () => {
    const faces = brushFaces({
      kind: 'planes',
      material: 'glass',
      solid: true,
      tags: [],
      planes: [
        { normal: [1, 0, 0], dist: 10 },
        { normal: [-1, 0, 0], dist: 10 },
        { normal: [0, 1, 0], dist: 10 },
        { normal: [0, -1, 0], dist: 10 },
        { normal: [0, 0, 1], dist: 10 },
        { normal: [0, 0, -1], dist: 10 },
      ],
    });
    expect(faces).toHaveLength(6);
    for (const face of faces) expect(face.verts).toHaveLength(4);
  });
});
