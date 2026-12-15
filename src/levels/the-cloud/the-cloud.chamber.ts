import { box, dataPillar, rackRow, slab } from './the-cloud.builders';
import { TC_CHECKPOINT_RADIUS, TC_SOUND_RADIUS } from './the-cloud.config';
import type { Section } from './the-cloud.types';

/**
 * The original servers. A quiet glass hall at the bottom of the Cloud: the
 * gauntlet's last bridge runs straight in, Pip's confession plays at the
 * door, and Ada and Plain wait in front of the humming machines. The glass
 * lift home to Lagoon Key is on the north wall, off the line, so nobody
 * leaves before choosing. No Flatteners: this is where you stand still.
 */
const FLOOR_Y = -640;

export const chamber: Section = {
  brushes: [
    slab([11400, 12800], [-800, 800], FLOOR_Y, 'glass', { id: 'server-hall-floor', tags: ['route'] }),
    // The original servers: one wall of chrome cabinets, the last gloss in the city.
    box([12400, FLOOR_Y, -520], [12700, FLOOR_Y + 420, 520], 'chrome', { id: 'original-servers', tags: ['landmark'] }),
    box([12396, FLOOR_Y + 40, -480], [12400, FLOOR_Y + 380, 480], 'screen', { solid: false, tags: ['landmark'] }),
    ...rackRow('hall-rack-n', [11600, 11900], [720, 800], FLOOR_Y, 260),
    ...rackRow('hall-rack-s', [11600, 11900], [-800, -720], FLOOR_Y, 260),
    // Back wall and ceiling of cloud, so a fast arrival stops at the servers.
    box([12700, FLOOR_Y, -800], [12800, FLOOR_Y + 600, 800], 'cloud', { id: 'hall-back-wall' }),
    box([11400, FLOOR_Y + 700, -800], [12800, FLOOR_Y + 760, 800], 'cloud', { solid: false }),
    // The glass lift home.
    box([11800, FLOOR_Y, 560], [12000, FLOOR_Y + 8, 760], 'glossy-plastic', { id: 'lift-pad', tags: ['landmark'] }),
    box([11792, FLOOR_Y, 552], [12008, FLOOR_Y + 600, 768], 'glass', { solid: false, tags: ['landmark'] }),
    ...dataPillar([11600, -560], FLOOR_Y, 360, 96),
    ...dataPillar([11600, 560], FLOOR_Y, 360, 96),
  ],
  entities: [
    { type: 'checkpoint', id: 'cp-server-hall', position: [11700, FLOOR_Y + 8, 0], yaw: -90, radius: TC_CHECKPOINT_RADIUS.hall },
    { type: 'npc', id: 'npc-council-ada', position: [12050, FLOOR_Y, -140], yaw: 90, characterId: 'ada', dialogueId: 'final-council' },
    { type: 'npc', id: 'npc-council-plain', position: [12050, FLOOR_Y, 140], yaw: 90, characterId: 'plain', dialogueId: 'final-council' },
    { type: 'sound', id: 'snd-original-servers', position: [12400, FLOOR_Y + 200, 0], soundId: 'original-servers', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-lift', position: [11900, FLOOR_Y + 100, 660], soundId: 'glass-lift', radius: TC_SOUND_RADIUS.machine },
    { type: 'prop', id: 'orb-council', position: [12200, FLOOR_Y + 160, 0], propId: 'data-orb', rotation: [0, 0, 0], scale: 3 },
  ],
  triggers: [
    { id: 'tc-server-hall', kind: 'event', min: [11500, FLOOR_Y, -800], max: [11620, FLOOR_Y + 400, 800], event: 'talk:pip-confession' },
    { id: 'tc-lift-home', kind: 'area-exit', min: [11800, FLOOR_Y, 480], max: [12000, FLOOR_Y + 200, 760], targetArea: 'lagoon-key' },
  ],
};
