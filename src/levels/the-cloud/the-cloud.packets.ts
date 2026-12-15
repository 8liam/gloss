import { box, slab } from './the-cloud.builders';
import { TC_CHECKPOINT_RADIUS, TC_LAYOUT, TC_PACKETS, TC_SOUND_RADIUS } from './the-cloud.config';
import { PACKETS_START } from './the-cloud.lines';
import type { BrushInput, Section } from './the-cloud.types';

/**
 * The packet stream (`tc-wallpaper-cloud-interior`, bhop gate). From the
 * lobby's south edge a line of floating data packets steps down to the west,
 * 32u per packet with hairline seams, so a hop never falls through a seam.
 * The last packet ends at an 800u gap with a 512u drop to the holiday-photo
 * island. A running jump from the very edge, air-strafing all the way down,
 * lands about 495u out, and a 400 u/s hop about 690u: both short. A bhop
 * chain leaves the stream near 770 u/s and clears the gap from anywhere on
 * the last packet. The wallpaper floats past the finish gate.
 * The island sits 128u above the spawn shelf: you drop back down, never up.
 */
const LOBBY_EDGE_X = TC_LAYOUT.lobbyEdgeX;
const LANE_Z = TC_LAYOUT.packetLaneZ;
const LOBBY_Y = TC_LAYOUT.lobbyY;

function packetBrushes(): { brushes: BrushInput[]; lastMinX: number; lastTopY: number } {
  const { length, seam, drop, count, halfWidth } = TC_PACKETS;
  const brushes: BrushInput[] = [];
  let maxX = LOBBY_EDGE_X - seam;
  let top = LOBBY_Y;
  for (let i = 0; i < count; i++) {
    top -= drop;
    const minX = maxX - length;
    brushes.push(slab([minX, maxX], [LANE_Z - halfWidth, LANE_Z + halfWidth], top, 'glass', { id: `packet-${i}`, tags: ['route'] }));
    // A glowing data core under each packet, render-only.
    brushes.push(box([minX + 48, top - 96, LANE_Z - 64], [maxX - 48, top - 40, LANE_Z + 64], 'screen', { solid: false }));
    if (i < count - 1) maxX = minX - seam;
    else return { brushes, lastMinX: minX, lastTopY: top };
  }
  return { brushes, lastMinX: maxX, lastTopY: top };
}

const stream = packetBrushes();
/** West edge of the last packet: the lip of the bhop gate. */
export const PACKET_EDGE_X = stream.lastMinX;
/** Top of the last packet. */
export const PACKET_EDGE_Y = stream.lastTopY;
const ISLAND_MAX_X = stream.lastMinX - TC_PACKETS.gateGap;
const ISLAND_Y = stream.lastTopY - TC_PACKETS.gateDrop;

export const packets: Section = {
  brushes: [
    ...stream.brushes,
    // Holiday-photo island: a cumulus carrying a slideshow nobody has opened since 2004.
    box([-2000, ISLAND_Y - 160, -1350], [ISLAND_MAX_X, ISLAND_Y, -850], 'cloud', { id: 'photo-island', tags: ['route', 'landmark'] }),
    box([-2080, ISLAND_Y - 240, -1420], [ISLAND_MAX_X + 60, ISLAND_Y - 40, -900], 'cloud', { solid: false }),
    box([-1960, ISLAND_Y + 40, -1340], [-1944, ISLAND_Y + 360, -1100], 'screen', { solid: false, tags: ['landmark'] }),
    box([-1960, ISLAND_Y + 40, -1100], [-1944, ISLAND_Y + 360, -860], 'screen', { solid: false, tags: ['landmark'] }),
  ],
  entities: [
    // Listed before the main-line checkpoints so it never overrides main progress; falls here reach it by trigger.
    { type: 'checkpoint', id: 'cp-packets', position: PACKETS_START, yaw: 90, radius: TC_CHECKPOINT_RADIUS.small },
    { type: 'wallpaper', id: 'wallpaper-cloud-interior', position: [-1650, ISLAND_Y + 40, LANE_Z], wallpaperId: 'cloud-interior' },
    { type: 'sound', id: 'snd-packet-stream', position: [1300, 760, LANE_Z], soundId: 'packet-stream', radius: TC_SOUND_RADIUS.machine },
    { type: 'sound', id: 'snd-photo-island', position: [-1700, ISLAND_Y + 120, LANE_Z], soundId: 'slideshow-chime', radius: TC_SOUND_RADIUS.machine },
  ],
  triggers: [
    // Anything that drops out of the stream or misses the island goes back to the stream's start.
    { id: 'packets-fall', kind: 'kill', min: [-2200, -600, -1600], max: [LOBBY_EDGE_X, -400, -840], checkpointId: 'cp-packets' },
  ],
};
