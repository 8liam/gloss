import { LEVEL_FORMAT_VERSION, toSourceUnits, type LevelInput, type MaterialId } from '../../lib/contracts';

/**
 * DEV ONLY. Renderer showcase, not a shipped area. It borrows the hub id
 * 'lagoon-key' only because LevelSchema requires a real AreaId; never load it
 * in production builds or register it as the hub.
 *
 * Authored in metres for readability and converted to Source units here,
 * so the exported object is plain LevelSchema data.
 */
export const DEV_SANDBOX_DEV_ONLY = true;

type V3 = [number, number, number];
const u = (m: number): number => Math.round(toSourceUnits(m) * 100) / 100;
const v = (x: number, y: number, z: number): V3 => [u(x), u(y), u(z)];
type BrushInput = LevelInput['brushes'][number];
const box = (material: MaterialId, min: V3, max: V3, tags: string[] = []): BrushInput => ({
  kind: 'aabb',
  material,
  min: v(...min),
  max: v(...max),
  tags,
});

const SQRT_HALF = Math.SQRT1_2;

/** Surf wedge: apex along Z at x = 50 m, 10 m high, 20 m wide, from z = 0 to 50 m. */
const surfRamp: BrushInput = {
  kind: 'planes',
  material: 'glossy-plastic',
  tags: ['surf'],
  planes: [
    { normal: [-SQRT_HALF, SQRT_HALF, 0], dist: u(-40 * SQRT_HALF) },
    { normal: [SQRT_HALF, SQRT_HALF, 0], dist: u(60 * SQRT_HALF) },
    { normal: [0, -1, 0], dist: 0 },
    { normal: [0, 0, -1], dist: 0 },
    { normal: [0, 0, 1], dist: u(50) },
  ],
};

export const DEV_SANDBOX_LEVEL = {
  formatVersion: LEVEL_FORMAT_VERSION,
  id: 'lagoon-key',
  name: 'Dev Sandbox (dev only)',
  sky: 'noon-bay',
  brushes: [
    // Beach slabs around the lagoon pit.
    box('sand', [-80, -2, -20], [80, 0, 60]),
    box('sand', [-10, -2, -80], [80, 0, -20]),
    box('sand', [-80, -2, -80], [-50, 0, -20]),
    box('sand', [-80, -6, -120], [80, -2, -80]),
    // Lagoon floor (tiles) under the water.
    box('tile', [-50, -4, -80], [-10, -3, -20]),
    // Lawn and hedges.
    box('grass', [-30, 0, 0], [30, 0.3, 40]),
    box('foliage', [-30, 0.3, 39], [30, 1.4, 40]),
    box('foliage', [-30, 0.3, 0], [-29, 1.4, 25]),
    // Spawn plaza.
    box('tile', [-10, 0, -15], [10, 0.15, -2]),
    box('rubber', [-10.5, 0, -15.5], [10.5, 0.1, -1.5]),
    // Glass towers with chrome caps and glossy bases.
    box('glossy-plastic', [14, 0, -46], [26, 1, -34]),
    box('glass', [15, 1, -45], [25, 40, -35], ['landmark']),
    box('chrome', [14.5, 40, -45.5], [25.5, 41, -34.5]),
    box('glossy-plastic', [31, 0, -31], [41, 1, -21]),
    box('glass', [32, 1, -30], [40, 28, -22], ['landmark']),
    box('chrome', [31.5, 28, -30.5], [40.5, 28.8, -21.5]),
    { kind: 'obb', material: 'glass', center: v(52, 19, -58), halfExtents: v(5, 18, 5), rotation: [0, 30, 0], tags: ['landmark'] },
    { kind: 'obb', material: 'chrome', center: v(52, 37.5, -58), halfExtents: v(5.4, 0.5, 5.4), rotation: [0, 30, 0], tags: [] },
    // Flat district inside the gloss field's flat region.
    box('concrete', [12, 0, 12], [22, 14, 22]),
    box('glass', [24, 0, 26], [29, 9, 34]),
    // Surf ramp.
    surfRamp,
    // Boardwalk across the lagoon on metal posts.
    box('wood', [-32, 0, -80], [-28, 0.3, -20]),
    box('metal', [-31.8, -3, -60.2], [-31.4, 0, -59.8]),
    box('metal', [-28.6, -3, -60.2], [-28.2, 0, -59.8]),
    box('metal', [-31.8, -3, -40.2], [-31.4, 0, -39.8]),
    box('metal', [-28.6, -3, -40.2], [-28.2, 0, -39.8]),
    // Media screen on chrome legs.
    box('screen', [-8, 4, -70.4], [8, 12, -70]),
    box('chrome', [-7.5, 0, -70.6], [-6.9, 4, -70]),
    box('chrome', [6.9, 0, -70.6], [7.5, 4, -70]),
    // Cloud platforms to jump between.
    box('cloud', [-6, 14, 18], [2, 15, 26]),
    box('cloud', [6, 18, 22], [12, 19, 28]),
    box('chrome', [-1, 0.3, 20], [-0.4, 14, 20.6]),
    // Wooden steps up to the lawn deck.
    box('wood', [-24, 0.3, 8], [-18, 1.3, 14]),
    box('wood', [-24, 1.3, 10], [-18, 2.3, 14]),
  ],
  ladders: [{ id: 'tower-ladder', min: v(19, 1, -35), max: v(21, 40, -34.6), facing: [0, 0, 1] }],
  entities: [
    { type: 'spawn', id: 'spawn', position: v(0, 0.15, -5), yaw: 0 },
    { type: 'checkpoint', id: 'cp-plaza', position: v(0, 0.15, -10), yaw: 0, radius: u(3) },
    { type: 'checkpoint', id: 'cp-ramp', position: v(50, 0, 55), yaw: 180, radius: u(4) },
    { type: 'water', id: 'lagoon', position: v(-30, -0.4, -50), size: [u(40), u(60)] },
    { type: 'water', id: 'open-sea', position: v(0, -1.2, -20), size: [u(2400), u(2400)] },
    // Second reflective body: each one draws inside the other's reflector pass (WebGPU regression cover).
    { type: 'water', id: 'tide-pool', position: v(30, 0.05, -45), size: [u(16), u(16)] },
    { type: 'orb-pickup', id: 'orb-a', position: v(-30, 0.3, -30), deliveryId: 'dev-delivery', radius: u(1.5) },
    { type: 'orb-dropoff', id: 'orb-b', position: v(20, 0, 5), deliveryId: 'dev-delivery', radius: u(2) },
    { type: 'fish', id: 'fish-dev', position: v(-20, 0, -15), fishId: 'dev-fish' },
    { type: 'npc', id: 'npc-wren', position: v(4, 0.15, -12), yaw: 200, characterId: 'wren' },
    { type: 'flattener', id: 'flattener-1', position: v(18, 0, 18), splineId: 'flat-patrol', speed: u(3), aggroRadius: u(12) },
    { type: 'prop', id: 'palm-1', position: v(-40, 0, -12), propId: 'palm-tree', rotation: [0, 20, 0], scale: 1 },
    { type: 'prop', id: 'palm-2', position: v(-55, 0, -10), propId: 'palm-tree', rotation: [0, 140, 0], scale: 1.2 },
    { type: 'prop', id: 'palm-3', position: v(-8, 0, -24), propId: 'palm-tree', rotation: [0, 80, 0], scale: 0.9 },
    { type: 'prop', id: 'palm-4', position: v(6, 0, -30), propId: 'palm-tree', rotation: [0, 260, 0], scale: 1.1 },
    { type: 'prop', id: 'palm-5', position: v(-62, 0, -30), propId: 'palm-tree', rotation: [0, 300, 0], scale: 1 },
    { type: 'prop', id: 'orb-prop-1', position: v(-14, 0.3, 4), propId: 'glass-orb', rotation: [0, 0, 0], scale: 1 },
    { type: 'prop', id: 'orb-prop-2', position: v(12, 0.15, -8), propId: 'glass-orb', rotation: [0, 0, 0], scale: 0.7 },
    { type: 'prop', id: 'umbrella-1', position: v(-6, 0, -20), propId: 'beach-umbrella', rotation: [0, 0, 0], scale: 1 },
    { type: 'prop', id: 'umbrella-2', position: v(-2, 0, -26), propId: 'beach-umbrella', rotation: [0, 40, 0], scale: 1 },
    { type: 'prop', id: 'buoy-1', position: v(-40, -0.45, -40), propId: 'buoy', rotation: [0, 0, 0], scale: 1 },
    { type: 'prop', id: 'buoy-2', position: v(-20, -0.45, -62), propId: 'buoy', rotation: [0, 0, 0], scale: 1 },
    { type: 'prop', id: 'bubbles-1', position: v(-16, 0.3, 30), propId: 'bubble-cluster', rotation: [0, 0, 0], scale: 1.4 },
    { type: 'sound', id: 'surf-ambience', position: v(-30, 0, -50), soundId: 'lagoon-lap', radius: u(30) },
  ],
  triggers: [{ id: 'lagoon-water', kind: 'water', min: v(-50, -3, -80), max: v(-10, -0.5, -20), checkpointId: 'cp-plaza' }],
  splines: [
    {
      id: 'fast-line',
      points: [v(0, 0.15, -5), v(0, 0.15, -30), v(30, 0, -12), v(50, 10, 10), v(50, 10, 45), v(10, 0.3, 30)],
      closed: false,
    },
    { id: 'flat-patrol', points: [v(14, 0, 24), v(28, 0, 24), v(28, 0, 38), v(14, 0, 38)], closed: true },
  ],
  routes: [{ id: 'dev-fast-line', kind: 'fast-line', splineId: 'fast-line', parSeconds: 30 }],
  glossField: {
    resolution: 128,
    boundsMin: [u(-80), u(-120)],
    boundsMax: [u(80), u(60)],
    initial: 'mixed',
    flatRegions: [{ min: [u(10), u(10)], max: [u(31), u(40)] }],
  },
  killPlaneY: u(-20),
} satisfies LevelInput;
