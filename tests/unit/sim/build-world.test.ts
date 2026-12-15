import { PlayerController, vec3 } from '@unsurf/cs-movement';
import { describe, expect, it } from 'vitest';
import { createMovementSettings, PHYSICS_DT, type LevelBrush } from '../../../src/lib/contracts';
import { brushFromPlanes, buildWorld } from '../../../src/lib/sim';

const common = { material: 'tile' as const, solid: true, tags: [] as string[] };

/** Drops a player from above (x, z) and returns where it comes to rest. */
function dropOnto(brushes: LevelBrush[], x: number, z: number, fromY: number): PlayerController {
  const world = buildWorld({ brushes, ladders: [] });
  const player = new PlayerController(world, createMovementSettings(), vec3(x, fromY, z));
  for (let i = 0; i < 128; i++) player.tick(PHYSICS_DT);
  return player;
}

describe('buildWorld', () => {
  it('collides with an aabb brush', () => {
    const p = dropOnto([{ kind: 'aabb', min: [-128, -32, -128], max: [128, 0, 128], ...common }], 0, 0, 64);
    expect(p.onGround).toBe(true);
    expect(p.origin.y).toBeCloseTo(0, 1);
  });

  it('collides with an obb brush rotated by Euler YXZ degrees', () => {
    // Yawed 45 degrees: still a flat top at center.y + halfExtents.y.
    const p = dropOnto(
      [{ kind: 'obb', center: [0, -16, 0], halfExtents: [128, 16, 128], rotation: [0, 45, 0], ...common }],
      0,
      0,
      64,
    );
    expect(p.onGround).toBe(true);
    expect(p.origin.y).toBeCloseTo(0, 1);
  });

  it('makes a 60-degree obb a surf slope, not a floor', () => {
    const world = buildWorld({
      brushes: [{ kind: 'obb', center: [0, -16, 0], halfExtents: [256, 16, 256], rotation: [-60, 0, 0], ...common }],
      ladders: [],
    });
    const player = new PlayerController(world, createMovementSettings(), vec3(0, 80, -40));
    let surfed = false;
    for (let i = 0; i < 64; i++) {
      player.tick(PHYSICS_DT);
      surfed ||= player.surfing;
    }
    expect(surfed).toBe(true);
    expect(player.onGround).toBe(false);
  });

  it('collides with a planes brush and computes its AABB from vertices', () => {
    const planes: LevelBrush = {
      kind: 'planes',
      planes: [
        { normal: [1, 0, 0], dist: 128 },
        { normal: [-1, 0, 0], dist: 128 },
        { normal: [0, 1, 0], dist: 0 },
        { normal: [0, -1, 0], dist: 32 },
        { normal: [0, 0, 1], dist: 128 },
        { normal: [0, 0, -1], dist: 128 },
      ],
      ...common,
    };
    const p = dropOnto([planes], 0, 0, 64);
    expect(p.onGround).toBe(true);
    expect(p.origin.y).toBeCloseTo(0, 1);

    const brush = brushFromPlanes(planes.kind === 'planes' ? planes.planes : []);
    expect(brush.min).toEqual({ x: -128, y: -32, z: -128 });
    expect(brush.max).toEqual({ x: 128, y: 0, z: 128 });
  });

  it('rejects an unbounded planes brush', () => {
    expect(() =>
      brushFromPlanes([
        { normal: [0, 1, 0], dist: 0 },
        { normal: [0, -1, 0], dist: 32 },
        { normal: [1, 0, 0], dist: 10 },
        { normal: [-1, 0, 0], dist: 10 },
      ]),
    ).toThrow(/unbounded/);
  });

  it('rejects a planes brush with a plane that is not a face, naming the brush', () => {
    const box = [
      { normal: [1, 0, 0], dist: 128 },
      { normal: [-1, 0, 0], dist: 128 },
      { normal: [0, 1, 0], dist: 0 },
      { normal: [0, -1, 0], dist: 32 },
      { normal: [0, 0, 1], dist: 128 },
      { normal: [0, 0, -1], dist: 128 },
    ] satisfies { normal: [number, number, number]; dist: number }[];
    // x <= 500 never touches the box.
    expect(() => brushFromPlanes([...box, { normal: [1, 0, 0], dist: 500 }], 'loose-wall')).toThrow(/"loose-wall": plane 6 touches 0/);
    // A plane that only clips one edge touches 2 vertices.
    expect(() => brushFromPlanes([...box, { normal: [1, 1, 0], dist: 128 }], 'edge-cut')).toThrow(/"edge-cut": plane 6 touches 2/);
    expect(() =>
      buildWorld({ brushes: [{ kind: 'planes', id: 'bad-brush', planes: [...box, { normal: [0, 1, 0], dist: 64 }], ...common }], ladders: [] }),
    ).toThrow(/bad-brush/);
  });

  it('skips render-only brushes and builds ladders', () => {
    const world = buildWorld({
      brushes: [{ kind: 'aabb', min: [-64, -32, -64], max: [64, 0, 64], ...common, solid: false }],
      ladders: [{ min: [0, 0, 0], max: [8, 128, 32], facing: [-1, 0, 0] }],
    });
    expect(world.solids).toHaveLength(0);
    expect(world.ladders).toHaveLength(1);
    expect(world.ladders[0]?.facing).toEqual({ x: -1, y: 0, z: 0 });
  });
});
