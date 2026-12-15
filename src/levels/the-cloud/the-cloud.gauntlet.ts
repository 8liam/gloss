import type { MaterialId, Vec3Tuple } from '../../lib/contracts';
import { box, dataPillar, rackRow, rampLanding, slab, surfRamp } from './the-cloud.builders';
import {
  TC_BRIDGE_HALF_WIDTH,
  TC_CHECKPOINT_RADIUS,
  TC_FLAT_STRIP_END_INSET,
  TC_FLAT_STRIP_HALF_WIDTH,
  TC_FLAT_STRIP_PIECE,
  TC_FLATTENERS,
  TC_GIANT_TOWER,
  TC_SOUND_RADIUS,
  TC_WEAVE_TOWER,
} from './the-cloud.config';
import { LINES } from './the-cloud.lines';
import type { BrushInput, EntityInput, FlatRegion, Section, SplineInput, SurfRampSpec } from './the-cloud.types';

/**
 * The gauntlet. Three glass surf drops, alternating sides, each landing on a
 * floor Clarity has already flattened. Running them at high gloss paints them
 * back. Surf exits are ballistic: you fly the first stretch of each floor.
 * Every floor then asks for a line:
 *
 *   lobby edge x 4400 y 896 -> surf 1 (faces -Z)
 *   bridge 1      y 384  x 5300..7200, step down 96u
 *   bridge 1 low  y 288  x 7200..8600: weave north of tower A, south of tower B
 *   -> surf 2 (faces +Z)
 *   rack aisle    y -224 x 9500..11400: the giant server tower stands across it.
 *                 Its 64u doorway is the straight shortcut; the open south
 *                 lane is safe but jogs. Step down 128u past it.
 *   aisle low     y -352 x 11400..12200
 *   -> surf 3 (faces -Z)
 *   bridge 3      y -864 x 13100..14400, under the cloud arch -> the original servers
 *
 * Flatteners flank every landing floor, and on the first two a faster chaser
 * trails up a side lane behind you, so whoever slows down after a ramp gets
 * caught. The last bridge's drones keep to its first stretch: the council
 * room past it is the one place you are meant to stand still.
 */
const W = TC_BRIDGE_HALF_WIDTH;
const STRIP = TC_FLAT_STRIP_HALF_WIDTH;

const ramps: SurfRampSpec[] = [
  { id: 'surf-1', deckEdgeX: 4400, deckY: 896, side: 1 },
  { id: 'surf-2', deckEdgeX: 8600, deckY: 288, side: -1 },
  { id: 'surf-3', deckEdgeX: 12200, deckY: -352, side: 1 },
];

/** A stretch of floor on the line. */
interface Floor {
  readonly id: string;
  readonly x: readonly [number, number];
  readonly y: number;
  readonly material: MaterialId;
}

/** The floor each ramp lands on, ending where the next part starts. Lower parts step down from them. */
function landingFloor(ramp: SurfRampSpec, id: string, endX: number, material: MaterialId): Floor {
  const landing = rampLanding(ramp);
  return { id, x: [landing.x, endX], y: landing.y, material };
}

const [surf1, surf2, surf3] = ramps;
const LANDINGS: Floor[] = [
  ...(surf1 ? [landingFloor(surf1, 'bridge-1', 7200, 'glass')] : []),
  ...(surf2 ? [landingFloor(surf2, 'rack-aisle', 11400, 'metal')] : []),
  ...(surf3 ? [landingFloor(surf3, 'bridge-3', 14400, 'glass')] : []),
];
const STEPS: Floor[] = [
  { id: 'bridge-1-low', x: [7200, 8600], y: 288, material: 'glass' },
  { id: 'rack-aisle-low', x: [11400, 12200], y: -352, material: 'metal' },
];
const FLOORS = [...LANDINGS, ...STEPS];

/** Flankers beside a landing floor, plus a front chaser on all but the last. */
function flankers(floor: Floor, index: number, endX: number): { entities: EntityInput[]; splines: SplineInput[] } {
  const f = TC_FLATTENERS.flank;
  const final = index === LANDINGS.length - 1;
  const from = floor.x[0] + f.startInset;
  const to = final ? from + TC_FLATTENERS.finalBridge.patrolLength : endX - f.endInset;
  const aggroRadius = final ? TC_FLATTENERS.finalBridge.aggroRadius : f.aggroRadius;
  const entities: EntityInput[] = [];
  const splines: SplineInput[] = [];
  for (const side of [1, -1] as const) {
    const name = `fl-${floor.id}-${side > 0 ? 'north' : 'south'}`;
    const start: Vec3Tuple = [from, floor.y + f.height, side * f.sideOffset];
    const end: Vec3Tuple = [to, floor.y + f.height, side * f.sideOffset];
    splines.push({ id: `${name}-patrol`, points: index % 2 === 0 ? [start, end] : [end, start] });
    entities.push({ type: 'flattener', id: name, position: index % 2 === 0 ? start : end, splineId: `${name}-patrol`, speed: f.speed, aggroRadius });
  }
  if (final) return { entities, splines };
  const c = TC_FLATTENERS.front;
  const lane = index % 2 === 0 ? 1 : -1;
  const chaser = `fl-${floor.id}-front`;
  const a: Vec3Tuple = [floor.x[0] - c.behind, floor.y + c.height, lane * c.sideOffset];
  const b: Vec3Tuple = [floor.x[1] - c.endInset, floor.y + c.height, lane * c.sideOffset];
  splines.push({ id: `${chaser}-trail`, points: [a, b] });
  entities.push({ type: 'flattener', id: chaser, position: a, splineId: `${chaser}-trail`, speed: c.speed, aggroRadius: c.aggroRadius });
  return { entities, splines };
}

/** A crosser sweeping across a landing floor where a half-speed surf exit lands. */
function crosser(floor: Floor, index: number): { entities: EntityInput[]; splines: SplineInput[] } {
  const c = TC_FLATTENERS.crosser;
  const x = floor.x[0] + (c.landingInset[index] ?? c.landingInset[0]);
  const id = `fl-${floor.id}-crosser`;
  const a: Vec3Tuple = [x, floor.y + c.height, -c.sweepHalfWidth];
  const b: Vec3Tuple = [x, floor.y + c.height, c.sweepHalfWidth];
  return {
    entities: [{ type: 'flattener', id, position: a, splineId: `${id}-sweep`, speed: c.speed, aggroRadius: c.aggroRadius }],
    splines: [{ id: `${id}-sweep`, points: [a, b] }],
  };
}

/** Each landing floor's flankers patrol on to the end of the step below it; its crosser sweeps the slow landing. */
const patrols = LANDINGS.flatMap((floor, i) => [flankers(floor, i, STEPS[i]?.x[1] ?? floor.x[1]), crosser(floor, i)]);

/** A server tower standing on the line: a solid rack body with screens on both long faces. */
function weaveTower(id: string, x: number, floorY: number): BrushInput[] {
  const { halfX, halfZ, height } = TC_WEAVE_TOWER;
  return [
    box([x - halfX, floorY, -halfZ], [x + halfX, floorY + height, halfZ], 'metal', { id, tags: ['landmark'] }),
    box([x - halfX + 12, floorY + 40, halfZ], [x + halfX - 12, floorY + height - 40, halfZ + 2], 'screen', { solid: false }),
    box([x - halfX + 12, floorY + 40, -halfZ - 2], [x + halfX - 12, floorY + height - 40, -halfZ], 'screen', { solid: false }),
    box([x - halfX - 8, floorY + height, -halfZ - 8], [x + halfX + 8, floorY + height + 24, halfZ + 8], 'chrome', { solid: false }),
  ];
}

/**
 * The giant server tower across the rack aisle, x 10800..11200. A doorway
 * through its middle (the shortcut), a solid mass north of it, a thin jamb
 * south of it, then the open south lane.
 */
function giantTower(floorY: number): BrushInput[] {
  const { doorHalfWidth: d, doorHeight, laneEdgeZ, topY } = TC_GIANT_TOWER;
  const x: [number, number] = [10800, 11200];
  return [
    box([x[0], floorY, d], [x[1], topY, W], 'metal', { id: 'giant-tower', tags: ['landmark'] }),
    box([x[0], floorY, laneEdgeZ], [x[1], floorY + doorHeight, -d], 'metal', { id: 'giant-tower-jamb', tags: ['landmark'] }),
    box([x[0], floorY + doorHeight, laneEdgeZ], [x[1], topY, d], 'metal', { id: 'giant-tower-lintel', tags: ['landmark'] }),
    // Screens up the west face, the doorway lit in a frame of light.
    box([x[0] - 2, floorY + doorHeight + 40, laneEdgeZ + 16], [x[0], topY - 200, W - 16], 'screen', { solid: false, tags: ['landmark'] }),
    box([x[0] - 2, floorY, -d - 8], [x[0], floorY + doorHeight + 8, -d], 'screen', { solid: false }),
    box([x[0] - 2, floorY, d], [x[0], floorY + doorHeight + 8, d + 8], 'screen', { solid: false }),
    box([x[0] - 24, topY, laneEdgeZ - 24], [x[1] + 24, topY + 48, W + 24], 'chrome', { solid: false, tags: ['landmark'] }),
  ];
}

/** The cloud arch over bridge 3: two cumulus legs outside the bridge and a span high over the line. Render-only. */
function cloudArch(x: number, floorY: number): BrushInput[] {
  return [
    box([x - 80, floorY - 300, W + 40], [x + 80, floorY + 520, W + 200], 'cloud', { solid: false, tags: ['landmark'] }),
    box([x - 80, floorY - 300, -W - 200], [x + 80, floorY + 520, -W - 40], 'cloud', { solid: false, tags: ['landmark'] }),
    box([x - 120, floorY + 440, -W - 240], [x + 120, floorY + 600, W + 240], 'cloud', { solid: false, tags: ['landmark'] }),
  ];
}

/** Z of the fast line at an X, interpolated between its points. */
function lineZ(x: number): number {
  const points = LINES.gauntletRoute.points;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a && b && x >= a[0] && x <= b[0] && b[0] > a[0]) return a[2] + ((b[2] - a[2]) * (x - a[0])) / (b[0] - a[0]);
  }
  return 0;
}

/**
 * The strip Clarity flattened down a floor: short pieces that follow the
 * fast line through the weave, so one fast pass can repaint all of it. The
 * last bridge's strip ends at the finish gate.
 */
function flatStrip(floor: Floor): FlatRegion[] {
  const end = floor.id === 'bridge-3' ? floor.x[1] - TC_FLAT_STRIP_END_INSET : floor.x[1];
  const out: FlatRegion[] = [];
  for (let x = floor.x[0]; x < end; x += TC_FLAT_STRIP_PIECE) {
    const to = Math.min(end, x + TC_FLAT_STRIP_PIECE);
    const z = lineZ((x + to) / 2);
    out.push({ min: [x, z - STRIP], max: [to, z + STRIP] });
  }
  return out;
}

const [bridge1, aisle, bridge3] = LANDINGS;
const [bridge1Low, aisleLow] = STEPS;

export const gauntlet: Section = {
  brushes: [
    ...ramps.map((r) => surfRamp(r)),
    ...FLOORS.map((f) => slab(f.x, [-W, W], f.y, f.material, { id: f.id, tags: ['route'] })),
    ...(bridge1Low ? [...weaveTower('weave-tower-a', 7500, bridge1Low.y), ...weaveTower('weave-tower-b', 8100, bridge1Low.y)] : []),
    // Rack aisle walls: racks either side of the aisle and its step, screens facing in.
    ...(aisle ? rackRow('aisle-rack-n', [aisle.x[0] + 200, 10700], [W + 16, W + 96], aisle.y, 224) : []),
    ...(aisle ? rackRow('aisle-rack-s', [aisle.x[0] + 200, 10700], [-W - 96, -W - 16], aisle.y, 224) : []),
    ...(aisleLow ? rackRow('aisle-low-rack-n', [aisleLow.x[0] + 100, aisleLow.x[1] - 100], [W + 16, W + 96], aisleLow.y, 224) : []),
    ...(aisleLow ? rackRow('aisle-low-rack-s', [aisleLow.x[0] + 100, aisleLow.x[1] - 100], [-W - 96, -W - 16], aisleLow.y, 224) : []),
    ...(aisle ? giantTower(aisle.y) : []),
    ...(bridge3 ? cloudArch(13850, bridge3.y) : []),
    // Cloud banks under the floors and the server skyline around the drops, render-only.
    ...FLOORS.map((f) => box([f.x[0] - 200, f.y - 420, -W - 400], [f.x[1] + 100, f.y - 120, W + 400], 'cloud', { solid: false })),
    ...dataPillar([5000, 900], 300, 900, 160),
    ...dataPillar([6600, -900], 0, 700, 128),
    ...dataPillar([8000, 1000], -300, 1100, 192),
    ...dataPillar([9300, -1000], -400, 900, 160),
    ...dataPillar([10400, 900], -700, 1600, 224),
    ...dataPillar([12700, -900], -900, 1000, 128),
    ...dataPillar([13400, 1000], -1000, 900, 160),
    // Glass rails along bridge 3, the last thing before the original servers.
    ...(bridge3
      ? [
          box([bridge3.x[0], bridge3.y, W - 8], [bridge3.x[1], bridge3.y + 48, W], 'glass', { solid: false }),
          box([bridge3.x[0], bridge3.y, -W], [bridge3.x[1], bridge3.y + 48, -W + 8], 'glass', { solid: false }),
        ]
      : []),
  ],
  entities: [
    ...(bridge1
      ? [{ type: 'checkpoint' as const, id: 'cp-bridge-1', position: [6500, bridge1.y + 8, 0] as Vec3Tuple, yaw: -90, radius: TC_CHECKPOINT_RADIUS.line }]
      : []),
    ...(aisle
      ? [{ type: 'checkpoint' as const, id: 'cp-rack-aisle', position: [10500, aisle.y + 8, 0] as Vec3Tuple, yaw: -90, radius: TC_CHECKPOINT_RADIUS.line }]
      : []),
    ...(bridge3
      ? [{ type: 'checkpoint' as const, id: 'cp-bridge-3', position: [14000, bridge3.y + 8, 0] as Vec3Tuple, yaw: -90, radius: TC_CHECKPOINT_RADIUS.line }]
      : []),
    ...patrols.flatMap((p) => p.entities),
    { type: 'sound', id: 'snd-surf-1', position: [4900, 650, -200], soundId: 'glass-ramp-hum', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-weave-towers', position: [7800, 500, 0], soundId: 'server-hum', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-rack-aisle', position: [10000, 0, 0], soundId: 'server-hum', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-giant-tower', position: [11000, 600, 0], soundId: 'giant-tower-thrum', radius: TC_SOUND_RADIUS.ambience },
    { type: 'sound', id: 'snd-cloud-arch', position: [13850, -400, 0], soundId: 'cloud-wind', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-flatten-front', position: [9000, 200, 0], soundId: 'clarity-front', radius: TC_SOUND_RADIUS.ambience },
    { type: 'prop', id: 'orb-bridge-1', position: [6200, 600, 420], propId: 'data-orb', rotation: [0, 0, 0], scale: 2 },
    { type: 'prop', id: 'orb-aisle', position: [10200, 200, -420], propId: 'data-orb', rotation: [0, 0, 0], scale: 2 },
    { type: 'prop', id: 'orb-arch', position: [13850, -300, 0], propId: 'data-orb', rotation: [0, 0, 0], scale: 2.5 },
  ],
  splines: patrols.flatMap((p) => p.splines),
  flatRegions: FLOORS.flatMap(flatStrip),
};
