import type { LevelInput } from '../../lib/contracts';
import { surfLinePoints, type Vec3 } from './media-district.builders';
import { BIG_SCREEN_RUN, BREAKING_NEWS_RUN, HEADLINE_LOOP, UPLINK_CLIMB } from './media-district.routes';

type SplineInput = NonNullable<LevelInput['splines']>[number];

/** Where the main story ends and the side tour starts and ends: the uplink dish. */
export const MD_HUB: Vec3 = [8224, 8, 0];

/** Low Feed sweep after the Big Screen: three lanes that repaint the flat band. */
const FEED_SWEEP: Vec3[] = [
  [5248, -504, -288],
  [6272, -504, -288], // release: run the east U-turn
  [6784, -504, -288],
  [6784, -504, 288], // hop the south lane west
  [5376, -504, 288], // release: run the west U-turn
  [4864, -504, 288],
  [4864, -504, 0], // hop the middle lane east
  [5632, -504, 0],
];

/** Low Feed to the clock-tower ladder, up, and across the Ticker Bridge to the north street. */
const CLOCK_CLIMB: Vec3[] = [
  [4800, -504, -1152],
  [4504, -504, -1280], // ladder base
  [4504, 8, -1280], // ladder top
  [4096, 8, -1280],
  [3456, 8, -1280],
];

/** North street west, through the arrival plaza's north side. */
const NORTH_STREET_WEST: Vec3[] = [
  [2048, 8, -1280],
  [768, 8, -1216],
];

export const MD_WALKTHROUGH_SPLINES: SplineInput[] = [
  // Main story.
  { id: 'wt-arrival', points: [[0, 8, 0], [320, 8, -160], [704, 8, -496]] },
  { id: 'wt-meet-dash', points: [[704, 8, -496], [480, 8, -900], [288, 8, -1168]] },
  { id: 'wt-repaint', points: [[288, 8, -1168], [640, 8, -320], [1024, 8, 0], ...BIG_SCREEN_RUN, ...FEED_SWEEP] },
  { id: 'wt-uplink', points: [[5632, -504, 0], ...UPLINK_CLIMB] },
  { id: 'exit-lagoon-key', points: [MD_HUB, [8592, 8, 0]] },

  // Side tour, hub to hub.
  {
    id: 'wt-slideshow',
    // Run over the gadget and on past it, so a leg that ends early still picks it up.
    points: [MD_HUB, [8256, 8, 576], [8256, 8, 1184], [7616, 8, 1184], [7616, 8, 1696], [7616, 8, 2048], [7616, 8, 2160]],
  },
  {
    id: 'wt-newsroom-drop',
    points: [[7616, 8, 2048], [7232, 8, 2048], [6880, -504, 1728], [6720, -504, 896], [5632, -504, 640], [5312, -504, 624]],
  },
  {
    id: 'wt-captain-gap',
    // Land on the island, run over Captain and on past him, so a leg that ends early still picks him up.
    points: [[5312, -504, 624], [5248, -504, 384], [5248, -504, -2048], [5248, -1272, -3008], [5120, -1272, -3264], [5040, -1272, -3420]],
  },
  {
    id: 'wt-captain-return',
    points: [
      [5040, -1272, -3420],
      [5440, -1272, -3200],
      [5696, -1528, -3200],
      [5868, -1528, -3200], // ladder base
      [5868, -248, -3200], // ladder top
      [6112, -504, -3200],
      [6112, -504, -2304],
      [5440, -504, -1792],
      [5328, -504, 160], // release: walk up to Mika
      [5312, -504, 624],
    ],
  },
  { id: 'wt-to-billboard-fan', points: [[5312, -504, 624], ...CLOCK_CLIMB, [3200, 8, -1408]] },
  {
    id: 'wt-media-dusk',
    points: [
      [3200, 8, -1408],
      [3328, 8, -1504], // ladder base
      [3328, 776, -1504], // ladder top
      [3328, 776, -1664],
      [3200, 776, -1792],
      [3484, 776, -1792],
      ...surfLinePoints(3584, 768, -1792),
      [5120, 392, -1792],
    ],
  },
  {
    id: 'wt-to-mika-billboard',
    points: [[5120, 392, -1792], [5440, 392, -1792], [5504, -504, -1792], ...CLOCK_CLIMB, ...NORTH_STREET_WEST, [704, 8, 0], [704, 8, 1216], [1104, 8, 1312]],
  },
  {
    id: 'wt-angelfish',
    points: [[1104, 8, 1312], [1216, 8, 1216], [2204, 8, 1216], ...surfLinePoints(2304, 0, 1216), [3904, -376, 1152]],
  },
  {
    id: 'wt-to-dash',
    // Come round the south side of the headline loop's start gate to Dash, so its clock doesn't start while Wren talks.
    points: [[3904, -376, 1152], [4736, -504, 1152], [4800, -504, 256], ...CLOCK_CLIMB, ...NORTH_STREET_WEST, [560, 8, -960], [300, 8, -960], [240, 8, -1150]],
  },
  { id: 'wt-headline-loop', points: [[288, 8, -1168], ...HEADLINE_LOOP] },
  { id: 'wt-to-anchor', points: [[384, 8, -1152], [640, 8, -320], [640, 8, 1104], [-320, 8, 1104]] },
  { id: 'wt-breaking-news', points: [[-320, 8, 1104], ...BREAKING_NEWS_RUN] },
  {
    id: 'wt-studio-to-uplink',
    // Paint the Low Feed's grey edges at run speed: both sides of the sticky block, then the north street west to the
    // gorge edge and back. Then take the sticky block like the fast line.
    points: [
      [6656, -504, 640],
      [7420, -504, 470], // release: run speed along the block's south side
      [6900, -504, 640],
      [6900, -504, -470],
      [7420, -504, -470], // along the block's north side
      [6900, -504, -640],
      [4600, -504, -560], // release: turn south along the gorge edge
      [4600, -504, 420],
      [5760, -504, 0],
      ...UPLINK_CLIMB,
    ],
  },
];
