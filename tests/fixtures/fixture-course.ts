import { LevelSchema, type Level, type LevelInput } from '../../src/lib/contracts';

/**
 * Test course, running along +X. Floor tops:
 *   start floor y=0 (x 0..1200) -> 160u gap (kill trigger) -> floor 2 y=0 (x 1360..2400)
 *   -> 60-degree surf ramp over a pit -> floor 3 y=-512 (x 3400..4800)
 *   -> 64u crouch-jump ledge at x=4300 -> ladder up the wall at x=4800 -> top deck y=-192.
 * A side yard (z 600..1200) on the start floor holds a Flattener away from the line.
 */
const SURF_ANGLE = 60;

export const FIXTURE_COURSE: LevelInput = {
  formatVersion: 1,
  id: 'lagoon-key',
  name: 'Fixture course',
  sky: 'noon-bay',
  brushes: [
    { id: 'start-floor', kind: 'aabb', min: [0, -32, -256], max: [1200, 0, 1200], material: 'tile' },
    { id: 'floor-2', kind: 'aabb', min: [1360, -32, -256], max: [2400, 0, 256], material: 'tile' },
    {
      id: 'surf-ramp',
      kind: 'obb',
      center: [2900, -280, -108.5],
      halfExtents: [500, 16, 360],
      rotation: [-SURF_ANGLE, 0, 0],
      material: 'glass',
      tags: ['surf'],
    },
    { id: 'floor-3', kind: 'aabb', min: [3300, -544, -256], max: [4800, -512, 256], material: 'tile' },
    { id: 'ledge', kind: 'aabb', min: [4300, -512, -256], max: [4800, -448, 256], material: 'concrete' },
    {
      id: 'ladder-wall',
      kind: 'planes',
      planes: [
        { normal: [-1, 0, 0], dist: -4800 },
        { normal: [1, 0, 0], dist: 4864 },
        { normal: [0, -1, 0], dist: 448 },
        { normal: [0, 1, 0], dist: -192 },
        { normal: [0, 0, -1], dist: 256 },
        { normal: [0, 0, 1], dist: 256 },
      ],
      material: 'metal',
    },
    { id: 'top-deck', kind: 'aabb', min: [4864, -224, -256], max: [5800, -192, 256], material: 'tile' },
    { id: 'decor-arch', kind: 'aabb', min: [400, 0, -400], max: [432, 200, -300], material: 'chrome', solid: false },
  ],
  ladders: [{ id: 'wall-ladder', min: [4796, -448, -32], max: [4800, -176, 32], facing: [-1, 0, 0] }],
  entities: [
    { type: 'spawn', id: 'spawn', position: [64, 8, 0], yaw: -90 },
    { type: 'checkpoint', id: 'cp-floor-2', position: [1500, 8, 0], yaw: -90, radius: 96 },
    { type: 'checkpoint', id: 'cp-ledge', position: [4450, -440, 0], yaw: -90, radius: 128 },
    { type: 'checkpoint', id: 'cp-yard', position: [800, 8, 900], yaw: -90, radius: 48 },
    // Off the line, inside the deck-sign trigger, for trigger and interact tests.
    { type: 'checkpoint', id: 'cp-deck', position: [5032, -184, 200], yaw: -90, radius: 16 },
    { type: 'orb-pickup', id: 'orb-start', position: [600, 40, 0], deliveryId: 'parcel', radius: 96 },
    { type: 'orb-dropoff', id: 'orb-end', position: [5150, -150, 0], deliveryId: 'parcel', radius: 96 },
    { type: 'fish', id: 'fish-deck', position: [5100, -130, 0], fishId: 'glass-guppy' },
    { type: 'flattener', id: 'flat-yard', position: [600, 48, 1000], splineId: 'yard-patrol', speed: 160, aggroRadius: 240 },
    { type: 'water', id: 'pit-water', position: [2900, -800, 0], size: [1000, 600] },
    { type: 'interact', id: 'deck-kiosk', position: [5032, -156, 200], radius: 64, event: 'kiosk-used' },
  ],
  triggers: [
    { id: 'gap-kill', kind: 'kill', min: [1200, -400, -512], max: [1360, -200, 512] },
    { id: 'pit-water', kind: 'water', min: [2400, -1000, -512], max: [3300, -800, 512], checkpointId: 'cp-floor-2' },
    { id: 'deck-sign', kind: 'event', min: [5000, -192, -256], max: [5064, 0, 256], event: 'deck-reached' },
    { id: 'deck-exit', kind: 'area-exit', min: [5700, -192, -256], max: [5800, 0, 256], targetArea: 'aquarium-plaza' },
  ],
  splines: [
    {
      id: 'fast-line',
      points: [
        [64, 8, 0], // 0 start
        [1100, 8, 0], // 1 before the gap
        [2300, 8, 0], // 2 end of floor 2
        [2500, -60, 0], // 3 onto the ramp
        [3300, -300, 0], // 4 off the ramp
        [3700, -504, 0], // 5 floor 3, stop hopping to slow down for the ledge
        [4200, -504, 0], // 6 crouch-jump takeoff
        [4560, -440, 0], // 7 on the ledge
        [4780, -440, 0], // 8 ladder base
        [4780, -184, 0], // 9 ladder top
        [5000, -184, 0], // 10 deck
        [5300, -184, 0], // 11 finish
      ],
    },
    {
      id: 'yard-patrol',
      closed: true,
      points: [
        [600, 48, 1000],
        [1000, 48, 1000],
        [1000, 48, 800],
        [600, 48, 800],
      ],
    },
  ],
  routes: [
    {
      id: 'fixture-fast-line',
      kind: 'fast-line',
      splineId: 'fast-line',
      parSeconds: 20,
      hints: [
        { at: 5, action: 'release-jump' },
        { at: 6, action: 'crouch-jump' },
        { at: 7, action: 'hold-jump' },
        { at: 8, action: 'release-jump' },
        { at: 10, action: 'hold-jump' },
      ],
    },
    // Par for the 'parcel' orb delivery. Delivery routes are not gate-timed.
    { id: 'parcel', kind: 'delivery', splineId: 'fast-line', parSeconds: 18 },
  ],
  glossField: {
    resolution: 128,
    boundsMin: [-512, -1024],
    boundsMax: [6144, 1536],
    initial: 'mixed',
    flatRegions: [{ min: [500, -160], max: [1200, 160] }],
  },
  killPlaneY: -1200,
};

export function loadFixtureCourse(): Level {
  return LevelSchema.parse(FIXTURE_COURSE);
}
