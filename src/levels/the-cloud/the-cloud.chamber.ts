import { box, dataPillar, rackRow, slab } from './the-cloud.builders';
import { TC_CHECKPOINT_RADIUS, TC_HALL, TC_SOUND_RADIUS } from './the-cloud.config';
import type { Section } from './the-cloud.types';

/**
 * The original servers. A quiet glass hall at the bottom of the Cloud: the
 * gauntlet's last bridge runs straight in, Pip's confession plays at the
 * door, and Ada and Plain wait in front of the humming machines. The glass
 * lift home to Lagoon Key is on the north wall, off the line, so nobody
 * leaves before choosing. No Flatteners: this is where you stand still.
 * Coordinates are offsets from the hall's west edge (TC_HALL.x0) and floor.
 */
const X = TC_HALL.x0;
const FLOOR_Y = TC_HALL.floorY;

export const chamber: Section = {
  brushes: [
    slab([X, X + 1400], [-800, 800], FLOOR_Y, 'glass', { id: 'server-hall-floor', tags: ['route'] }),
    // The original servers: one wall of chrome cabinets, the last gloss in the city.
    box([X + 1000, FLOOR_Y, -520], [X + 1300, FLOOR_Y + 420, 520], 'chrome', { id: 'original-servers', tags: ['landmark'] }),
    box([X + 996, FLOOR_Y + 40, -480], [X + 1000, FLOOR_Y + 380, 480], 'screen', { solid: false, tags: ['landmark'] }),
    // Their glow, a render-only light column up through the cloud ceiling: the beacon you see from the top of every surf drop.
    box([X + 1080, FLOOR_Y + 420, -200], [X + 1220, FLOOR_Y + 2400, 200], 'screen', { solid: false, tags: ['landmark'] }),
    ...rackRow('hall-rack-n', [X + 200, X + 500], [720, 800], FLOOR_Y, 260),
    ...rackRow('hall-rack-s', [X + 200, X + 500], [-800, -720], FLOOR_Y, 260),
    // Back wall and ceiling of cloud, so a fast arrival stops at the servers.
    box([X + 1300, FLOOR_Y, -800], [X + 1400, FLOOR_Y + 600, 800], 'cloud', { id: 'hall-back-wall' }),
    box([X, FLOOR_Y + 700, -800], [X + 1400, FLOOR_Y + 760, 800], 'cloud', { solid: false }),
    // The glass lift home.
    box([X + 400, FLOOR_Y, 560], [X + 600, FLOOR_Y + 8, 760], 'glossy-plastic', { id: 'lift-pad', tags: ['landmark'] }),
    box([X + 392, FLOOR_Y, 552], [X + 608, FLOOR_Y + 600, 768], 'glass', { solid: false, tags: ['landmark'] }),
    ...dataPillar([X + 200, -560], FLOOR_Y, 360, 96),
    ...dataPillar([X + 200, 560], FLOOR_Y, 360, 96),
  ],
  entities: [
    { type: 'checkpoint', id: 'cp-server-hall', position: [X + 300, FLOOR_Y + 8, 0], yaw: -90, radius: TC_CHECKPOINT_RADIUS.hall },
    { type: 'npc', id: 'npc-council-ada', position: [X + 650, FLOOR_Y, -140], yaw: 90, characterId: 'ada', dialogueId: 'final-council' },
    { type: 'npc', id: 'npc-council-plain', position: [X + 650, FLOOR_Y, 140], yaw: 90, characterId: 'plain', dialogueId: 'final-council' },
    { type: 'sound', id: 'snd-original-servers', position: [X + 1000, FLOOR_Y + 200, 0], soundId: 'original-servers', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-lift', position: [X + 500, FLOOR_Y + 100, 660], soundId: 'glass-lift', radius: TC_SOUND_RADIUS.machine },
    { type: 'prop', id: 'orb-council', position: [X + 800, FLOOR_Y + 160, 0], propId: 'data-orb', rotation: [0, 0, 0], scale: 3 },
  ],
  triggers: [
    { id: 'tc-server-hall', kind: 'event', min: [X + 100, FLOOR_Y, -800], max: [X + 220, FLOOR_Y + 400, 800], event: 'talk:pip-confession' },
    { id: 'tc-lift-home', kind: 'area-exit', min: [X + 400, FLOOR_Y, 480], max: [X + 600, FLOOR_Y + 200, 760], targetArea: 'lagoon-key' },
  ],
};
