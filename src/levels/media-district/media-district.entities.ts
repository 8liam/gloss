import type { LevelInput } from '../../lib/contracts';
import type { Vec3 } from './media-district.builders';
import { MD_FLATTENER_HOVER as HOVER, MD_FLATTENERS, MD_LEVELS as L, MD_RADII } from './media-district.config';

type EntityInput = LevelInput['entities'][number];
type SplineInput = NonNullable<LevelInput['splines']>[number];
type TriggerInput = NonNullable<LevelInput['triggers']>[number];

/** Yaw facing +X (east) and -X (west), +Z (south) and -Z (north). */
const YAW = { east: -90, west: 90, south: 180, north: 0 } as const;

/**
 * Checkpoints only advance in entity order, so they are listed in the order
 * the walkthrough first reaches them: Dash's corner and the main line, then
 * the side tour. Void kill volumes name their own checkpoint.
 */
const checkpoints: EntityInput[] = [
  { type: 'checkpoint', id: 'cp-dash', position: [384, 8, -1152], yaw: YAW.east, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-avenue-end', position: [3328, 8, 0], yaw: YAW.east, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-feed-landing', position: [4884, -504, -96], yaw: YAW.east, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-sticky', position: [6600, -504, 0], yaw: YAW.east, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-uplink', position: [7900, 8, 0], yaw: YAW.east, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-newsroom', position: [7616, 8, 1792], yaw: YAW.south, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-captain', position: [5248, -504, 384], yaw: YAW.north, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-island', position: [5120, -1272, -3072], yaw: YAW.east, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-clock', position: [4608, -504, -1280], yaw: YAW.west, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-billboard-top', position: [3328, 776, -1792], yaw: YAW.east, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-tank-street', position: [1600, 8, 1216], yaw: YAW.east, radius: MD_RADII.checkpoint },
  { type: 'checkpoint', id: 'cp-anchor', position: [-384, 8, 1040], yaw: YAW.north, radius: MD_RADII.checkpoint },
];

const npcs: EntityInput[] = [
  { type: 'npc', id: 'npc-plain', position: [736, 8, -520], yaw: YAW.west, characterId: 'plain', dialogueId: 'plain-face-to-face' },
  { type: 'npc', id: 'npc-dash-media', position: [256, 8, -1192], yaw: YAW.east, characterId: 'dash', dialogueId: 'dash-returns' },
  { type: 'npc', id: 'npc-anchor', position: [-352, 8, 1128], yaw: YAW.east, characterId: 'citizen', ambientId: 'md-citizens' },
  { type: 'npc', id: 'npc-mika-billboard', position: [1136, 8, 1336], yaw: YAW.east, characterId: 'mika' },
  { type: 'npc', id: 'npc-billboard-fan', position: [3168, 8, -1432], yaw: YAW.north, characterId: 'citizen', ambientId: 'md-citizens' },
  { type: 'npc', id: 'npc-mika-media', position: [5272, -504, 600], yaw: YAW.north, characterId: 'mika', dialogueId: 'mika-captain' },
];

const items: EntityInput[] = [
  { type: 'orb-pickup', id: 'md-orb-bulletin', position: [-384, 40, 784], deliveryId: 'md-breaking-news', radius: MD_RADII.orb },
  { type: 'orb-dropoff', id: 'md-orb-studio', position: [6656, -470, 640], deliveryId: 'md-breaking-news', radius: MD_RADII.orb },
  { type: 'fish', id: 'md-fish-angelfish', position: [3904, -344, 1152], fishId: 'lens-flare-angelfish' },
  { type: 'fish', id: 'md-fish-captain', position: [5120, -1240, -3264], fishId: 'captain' },
  { type: 'gadget', id: 'md-gadget-slideshow', position: [7616, 40, 2048], gadgetId: 'photo-slideshow' },
  { type: 'wallpaper', id: 'md-wallpaper-dusk', position: [5120, 424, -1792], wallpaperId: 'media-dusk' },
];

/** One sound per landmark machine. */
const sounds: EntityInput[] = [
  { type: 'sound', id: 'md-sound-clock', position: [4354, 256, -1280], soundId: 'md-clock-tick', radius: MD_RADII.sound },
  { type: 'sound', id: 'md-sound-cpu-meter', position: [8480, 512, 576], soundId: 'md-cpu-hum', radius: MD_RADII.sound },
  { type: 'sound', id: 'md-sound-uplink', position: [8224, 352, 0], soundId: 'md-uplink-beep', radius: MD_RADII.sound },
  { type: 'sound', id: 'md-sound-sticky', position: [7264, -400, 0], soundId: 'md-sticky-rustle', radius: MD_RADII.sound },
  { type: 'sound', id: 'md-sound-slideshow', position: [7744, 224, 2272], soundId: 'md-slideshow-whir', radius: MD_RADII.sound },
  { type: 'sound', id: 'md-sound-big-screen', position: [4084, -200, -200], soundId: 'md-billboard-buzz', radius: MD_RADII.sound },
  { type: 'sound', id: 'md-sound-tallest', position: [3328, 900, -1792], soundId: 'md-billboard-buzz', radius: MD_RADII.sound },
  { type: 'sound', id: 'md-sound-tank', position: [3808, -128, 1440], soundId: 'bubble', radius: MD_RADII.sound },
  { type: 'sound', id: 'md-sound-headline', position: [2048, 544, -672], soundId: 'md-headline-ticker', radius: MD_RADII.sound },
];

const visuals: EntityInput[] = [{ type: 'water', id: 'md-tank-water', position: [3808, 128, 1440], size: [1088, 64] }];

interface Patrol {
  readonly id: string;
  readonly role: keyof typeof MD_FLATTENERS;
  readonly points: Vec3[];
  readonly closed: boolean;
}

/** Floor-relative rectangle patrol at hover height. */
function loop(x0: number, x1: number, z0: number, z1: number, floor: number): Vec3[] {
  const y = floor + HOVER;
  return [
    [x0, y, z0],
    [x1, y, z0],
    [x1, y, z1],
    [x0, y, z1],
  ];
}

/**
 * Each patrol sits one aggro radius or less off a line, next to a place a
 * player is tempted to stop: the Low Feed street, the island, the lid,
 * the newsroom roof. Hunt speed is under the line speed there.
 */
const patrols: Patrol[] = [
  { id: 'avenue-north', role: 'avenue', points: [[1400, 288, -192], [3200, 288, -192]], closed: false },
  { id: 'avenue-south', role: 'avenue', points: [[3200, 288, 192], [1400, 288, 192]], closed: false },
  { id: 'north-street', role: 'avenue', points: [[1400, 288, -1280], [3000, 288, -1280]], closed: false },
  { id: 'feed-street', role: 'feed', points: loop(5632, 6144, -704, -512, L.feed), closed: true },
  { id: 'feed-north', role: 'feed', points: loop(6272, 7168, -1536, -1152, L.feed), closed: true },
  { id: 'island', role: 'guard', points: loop(4800, 4992, -3520, -3008, L.island), closed: true },
  { id: 'tank-lid', role: 'guard', points: [[3328, -384 + HOVER, 1408], [4352, -384 + HOVER, 1408]], closed: false },
  // Off the east edge of catwalk node A: it wakes as a player rounds the node and chases them down catwalk 2.
  { id: 'catwalk', role: 'catwalk', points: [[8432, L.deck + HOVER, 1152], [8432, L.deck + HOVER, 1216]], closed: false },
  { id: 'newsroom', role: 'guard', points: [[7424, L.deck + HOVER, 2240], [8064, L.deck + HOVER, 2240]], closed: false },
  { id: 'uplink-roof', role: 'guard', points: loop(8384, 8576, -704, -448, L.deck), closed: true },
];

const flatteners: EntityInput[] = patrols.map((p) => ({
  type: 'flattener',
  id: `md-flattener-${p.id}`,
  position: p.points[0] ?? [0, 0, 0],
  splineId: `md-patrol-${p.id}`,
  ...MD_FLATTENERS[p.role],
}));

export const MD_PATROL_SPLINES: SplineInput[] = patrols.map((p) => ({ id: `md-patrol-${p.id}`, points: p.points, closed: p.closed }));

export const MD_ENTITIES: EntityInput[] = [
  { type: 'spawn', id: 'md-spawn', position: [0, 8, 0], yaw: YAW.east },
  ...checkpoints,
  ...npcs,
  ...items,
  ...sounds,
  ...visuals,
  ...flatteners,
];

/** Kill volumes under the voids, each sending the player back to the start of the section they fell from. */
const kills: TriggerInput[] = [
  { id: 'md-kill-gorge-north', kind: 'kill', min: [3584, -1900, -2112], max: [4484, -1700, -640], checkpointId: 'cp-billboard-top' },
  { id: 'md-kill-gorge-fast', kind: 'kill', min: [3584, -1900, -640], max: [4484, -1700, 704], checkpointId: 'cp-avenue-end' },
  { id: 'md-kill-gorge-tank', kind: 'kill', min: [2304, -1900, 704], max: [4484, -1700, 1600], checkpointId: 'cp-tank-street' },
  { id: 'md-kill-sinkhole', kind: 'kill', min: [4484, -1900, -2816], max: [5888, -1700, -2048], checkpointId: 'cp-captain' },
  { id: 'md-kill-catwalks', kind: 'kill', min: [7552, -1900, 768], max: [8640, -1700, 1600], checkpointId: 'cp-uplink' },
];

export const MD_TRIGGERS: TriggerInput[] = [
  { id: 'md-arrival', kind: 'event', min: [256, 0, -1536], max: [384, 256, 1536], event: 'md-arrival' },
  { id: 'md-uplink', kind: 'event', min: [8000, 0, -768], max: [8320, 256, 768], event: 'md-uplink' },
  { id: 'md-lens-flare-angelfish-ledge', kind: 'event', min: [3204, -384, 960], max: [3704, -160, 1472], event: 'md-lens-flare-angelfish-ledge' },
  { id: 'md-captain-gap', kind: 'event', min: [4736, -1280, -3712], max: [5504, -1024, -2816], event: 'md-captain-gap' },
  // The airspace over the billboard frame: only a rider coming off the tallest billboard is ever up here.
  { id: 'md-media-dusk-ledge', kind: 'event', min: [4484, 384, -2048], max: [5376, 1024, -1536], event: 'md-media-dusk-ledge' },
  { id: 'md-photo-slideshow-catwalk', kind: 'event', min: [7488, 0, 1600], max: [7744, 200, 1728], event: 'md-photo-slideshow-catwalk' },
  { id: 'md-exit-lagoon-key', kind: 'area-exit', min: [8512, 0, -256], max: [8640, 256, 256], targetArea: 'lagoon-key' },
  ...kills,
];
