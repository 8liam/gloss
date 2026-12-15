import type { Vec3Tuple } from '../../lib/contracts';
import { box, dataPillar, rackRow, rampLanding, slab, surfRamp } from './the-cloud.builders';
import { TC_BRIDGE_HALF_WIDTH, TC_CHECKPOINT_RADIUS, TC_FLAT_STRIP_HALF_WIDTH, TC_FLATTENERS, TC_SOUND_RADIUS } from './the-cloud.config';
import type { EntityInput, Section, SplineInput, SurfRampSpec } from './the-cloud.types';

/**
 * The gauntlet. Three glass surf drops, alternating sides, joined by two
 * glass bridges and a server-rack aisle. Clarity has already flattened the
 * floors between the ramps: running them at high gloss paints them back.
 * Surf exits are ballistic: you fly most of each floor and land near its far
 * end. Flatteners flank every floor, and on the first two floors a faster
 * chaser trails up a side lane behind you, so whoever slows down after a ramp
 * gets caught. The last bridge's drones keep to its first stretch: the
 * council room past it is the one place you are meant to stand still.
 *
 *   lobby edge x 4400 y 896 -> surf 1 (faces -Z) -> bridge 1 y 384  x 5300..6800
 *   -> surf 2 (faces +Z) -> rack aisle y -128 x 7700..9200
 *   -> surf 3 (faces -Z) -> bridge 3 y -640 x 10100..11400 -> original servers
 */
const W = TC_BRIDGE_HALF_WIDTH;
const STRIP = TC_FLAT_STRIP_HALF_WIDTH;

const ramps: SurfRampSpec[] = [
  { id: 'surf-1', deckEdgeX: 4400, deckY: 896, side: 1 },
  { id: 'surf-2', deckEdgeX: 6800, deckY: 384, side: -1 },
  { id: 'surf-3', deckEdgeX: 9200, deckY: -128, side: 1 },
];

/** The floor each ramp lands on, ending where the next ramp's deck edge is. */
interface Floor {
  readonly id: string;
  readonly x: readonly [number, number];
  readonly y: number;
}

function floors(): Floor[] {
  const ends = [6800, 9200, 11400];
  const ids = ['bridge-1', 'rack-aisle', 'bridge-3'];
  return ramps.map((ramp, i) => {
    const landing = rampLanding(ramp);
    return { id: ids[i] ?? `floor-${i}`, x: [landing.x, ends[i] ?? landing.x + 1000], y: landing.y };
  });
}

const FLOORS = floors();

function flankers(floor: Floor, index: number): { entities: EntityInput[]; splines: SplineInput[] } {
  const f = TC_FLATTENERS.flank;
  const final = index === FLOORS.length - 1;
  const from = floor.x[0] + f.startInset;
  const to = final ? from + TC_FLATTENERS.finalBridge.patrolLength : floor.x[1] - f.endInset;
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

const patrols = FLOORS.map(flankers);

const [bridge1, aisle, bridge3] = FLOORS;

export const gauntlet: Section = {
  brushes: [
    ...ramps.map((r) => surfRamp(r)),
    ...FLOORS.map((f) => slab(f.x, [-W, W], f.y, f.id === 'rack-aisle' ? 'metal' : 'glass', { id: f.id, tags: ['route'] })),
    // Rack aisle walls: racks either side of the aisle, screens facing in.
    ...(aisle ? [...rackRow('aisle-rack-n', [aisle.x[0] + 200, aisle.x[1] - 100], [W + 16, W + 96], aisle.y, 224)] : []),
    ...(aisle ? [...rackRow('aisle-rack-s', [aisle.x[0] + 200, aisle.x[1] - 100], [-W - 96, -W - 16], aisle.y, 224)] : []),
    // Cloud banks under the bridges and the server skyline around the drops, render-only.
    ...FLOORS.map((f) => box([f.x[0] - 200, f.y - 420, -W - 400], [f.x[1] + 100, f.y - 120, W + 400], 'cloud', { solid: false })),
    ...dataPillar([5000, 900], 300, 900, 160),
    ...dataPillar([6100, -900], 0, 700, 128),
    ...dataPillar([7400, 1000], -300, 1100, 192),
    ...dataPillar([8600, -1000], -400, 900, 160),
    ...dataPillar([9900, 900], -700, 1000, 128),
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
      ? [{ type: 'checkpoint' as const, id: 'cp-rack-aisle', position: [9000, aisle.y + 8, 0] as Vec3Tuple, yaw: -90, radius: TC_CHECKPOINT_RADIUS.line }]
      : []),
    ...(bridge3
      ? [{ type: 'checkpoint' as const, id: 'cp-bridge-3', position: [11000, bridge3.y + 8, 0] as Vec3Tuple, yaw: -90, radius: TC_CHECKPOINT_RADIUS.line }]
      : []),
    ...patrols.flatMap((p) => p.entities),
    { type: 'sound', id: 'snd-surf-1', position: [4900, 650, -200], soundId: 'glass-ramp-hum', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-rack-aisle', position: [8450, 0, 0], soundId: 'server-hum', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-flatten-front', position: [7400, 200, 0], soundId: 'clarity-front', radius: TC_SOUND_RADIUS.ambience },
    { type: 'prop', id: 'orb-bridge-1', position: [6200, 600, 420], propId: 'data-orb', rotation: [0, 0, 0], scale: 2 },
    { type: 'prop', id: 'orb-aisle', position: [8700, 200, -420], propId: 'data-orb', rotation: [0, 0, 0], scale: 2 },
  ],
  splines: patrols.flatMap((p) => p.splines),
  flatRegions: FLOORS.map((f) => ({ min: [f.x[0], -STRIP], max: [f.x[1], STRIP] })),
};
