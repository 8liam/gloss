import { box, dataPillar, puff, rackRow, slab } from './the-cloud.builders';
import { TC_CHECKPOINT_RADIUS, TC_FLATTENERS, TC_LAYOUT, TC_SOUND_RADIUS } from './the-cloud.config';
import { LOBBY_POINT, SPAWN_POINT } from './the-cloud.lines';
import type { Section } from './the-cloud.types';

/**
 * The ascent. A wide cloud shelf above the bay, two cumulus puffs that only a
 * crouch-jump clears, then a server-rack tower with a maintenance ladder up
 * into the lobby of the server space.
 *
 *   shelf  y 0     x -2000..1400
 *   puff 1 y 64    x 1400..1900   (64u face: crouch-jump)
 *   puff 2 y 128   x 1900..2300   (64u face: crouch-jump)
 *   tower  y ..896 x 2300..2364   (ladder on its -X face)
 *   lobby  y 896   x 2364..4400, z -1300..600
 */
const LOBBY_Y = TC_LAYOUT.lobbyY;
const LOBBY_EDGE_X = TC_LAYOUT.lobbyEdgeX;

export const ascent: Section = {
  brushes: [
    // The cloud shelf: a long cumulus top with soft render-only bulges under its rim.
    box([-2000, -160, -800], [1400, 0, 800], 'cloud', { id: 'shelf', tags: ['route'] }),
    box([-2100, -260, -880], [-600, -40, 880], 'cloud', { solid: false }),
    box([-700, -300, -900], [900, -60, 900], 'cloud', { solid: false }),
    box([800, -240, -860], [1500, -30, 860], 'cloud', { solid: false }),
    ...puff('puff-1', [1400, 1900], [-256, 256], 64, 128),
    ...puff('puff-2', [1900, 2300], [-256, 256], 128, 160),

    // Rack tower: the first server rack you meet, tall enough to climb into the Cloud.
    box([2300, -200, -160], [LOBBY_EDGE_X, LOBBY_Y, 160], 'metal', { id: 'rack-tower', tags: ['landmark'] }),
    box([2296, 200, -150], [2298, LOBBY_Y - 40, -40], 'screen', { solid: false }),
    box([2296, 200, 40], [2298, LOBBY_Y - 40, 150], 'screen', { solid: false }),
    box([2280, LOBBY_Y + 120, -200], [2380, LOBBY_Y + 136, 200], 'chrome', { solid: false, tags: ['landmark'] }),

    // Lobby deck: a glass floor laid over the cloud, server racks along the north wall.
    slab([LOBBY_EDGE_X, 4400], [-1300, 600], LOBBY_Y, 'glass', { id: 'lobby-deck', tags: ['route'] }),
    ...rackRow('lobby-rack', [2700, 4300], [480, 560], LOBBY_Y, 192),
    ...dataPillar([2450, -700], LOBBY_Y, 420, 96),
    ...dataPillar([4300, 520], LOBBY_Y, 520, 128),
    box([LOBBY_EDGE_X, LOBBY_Y - 400, -1300], [4400, LOBBY_Y - 32, 600], 'cloud', { solid: false }),
  ],
  ladders: [{ id: 'rack-ladder', min: [2296, 128, -32], max: [2300, LOBBY_Y + 16, 32], facing: [-1, 0, 0] }],
  entities: [
    { type: 'spawn', id: 'spawn', position: SPAWN_POINT, yaw: -90 },
    { type: 'checkpoint', id: 'cp-puffs', position: [2050, 136, 0], yaw: -90, radius: TC_CHECKPOINT_RADIUS.small },
    { type: 'checkpoint', id: 'cp-lobby', position: LOBBY_POINT, yaw: -90, radius: TC_CHECKPOINT_RADIUS.line },
    { type: 'npc', id: 'npc-echo', position: [2800, LOBBY_Y, 400], yaw: 180, characterId: 'citizen', ambientId: 'tc-echoes' },
    {
      type: 'flattener',
      id: 'fl-lobby',
      position: [2900, LOBBY_Y + 48, 340],
      splineId: 'fl-lobby-patrol',
      speed: TC_FLATTENERS.lobby.speed,
      aggroRadius: TC_FLATTENERS.lobby.aggroRadius,
    },
    { type: 'prop', id: 'orb-lobby-1', position: [3200, LOBBY_Y + 96, 300], propId: 'data-orb', rotation: [0, 0, 0], scale: 1 },
    { type: 'prop', id: 'orb-lobby-2', position: [3700, LOBBY_Y + 140, -400], propId: 'data-orb', rotation: [0, 0, 0], scale: 1.5 },
    { type: 'sound', id: 'snd-shelf-wind', position: [0, 64, 0], soundId: 'cloud-wind', radius: TC_SOUND_RADIUS.ambience },
    { type: 'sound', id: 'snd-rack-tower', position: [2332, 500, 0], soundId: 'server-hum', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-lobby-racks', position: [3500, LOBBY_Y + 96, 520], soundId: 'server-hum', radius: TC_SOUND_RADIUS.machine },
  ],
  triggers: [{ id: 'tc-ascent', kind: 'event', min: [2300, LOBBY_Y, -300], max: [2700, LOBBY_Y + 200, 300], event: 'tc-ascent' }],
  splines: [
    {
      id: 'fl-lobby-patrol',
      points: [
        [2900, LOBBY_Y + 48, 340],
        [4200, LOBBY_Y + 48, 340],
      ],
    },
  ],
};
