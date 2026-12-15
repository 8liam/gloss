import { box, ladderX, ladderZ, orb, slab, surfRamp, type BrushInput, type LadderInput } from './media-district.builders';
import { MD_LEVELS as L } from './media-district.config';

/**
 * Media District brushes, west to east, travel +X.
 *
 * Upper deck (y 0): arrival plaza, Broadcast Avenue, the headline ring around
 * the Headline block, Tank Street, the tallest billboard, the Ticker Bridge.
 * Signal Gorge (x 3584..4484): void, crossed by three billboard surf ramps.
 * Low Feed (y -512): the sunken flat plaza, the sinkhole with Captain's
 * island, the sticky-note block and the CPU-meter uplink tower.
 */

const deck: BrushInput[] = [
  slab('md-arrival-plaza', [-512, 1024, -1536, 1536], L.deck, 'tile', { tags: ['route'] }),
  slab('md-broadcast-avenue', [1024, 3584, -320, 320], L.deck, 'tile', { tags: ['route'] }),
  slab('md-north-street', [1024, 3584, -1536, -1024], L.deck, 'tile'),
  slab('md-ring-connector', [3072, 3584, -1024, -320], L.deck, 'tile'),
  slab('md-tank-street', [1024, 2304, 896, 1536], L.deck, 'tile'),
  slab('md-ticker-bridge', [3584, 4224, -1408, -1152], L.deck, 'glossy-plastic'),
];

/** Buildings that wall the deck streets. Their faces are billboards. */
const buildings: BrushInput[] = [
  box('md-headline-block', [1024, 3072, -1024, -320], -256, 640, 'glass', { tags: ['landmark'] }),
  box('md-billboard-row', [1024, 3584, 320, 896], -256, 384, 'glass'),
  // Tallest billboard: a screen tower whose roof is the media-dusk surf start.
  box('md-tallest-billboard-tower', [3072, 3584, -2048, -1536], -256, 768, 'screen', { tags: ['landmark'] }),
  // Desktop clock tower: the climb back from the Low Feed to the Ticker Bridge.
  box('md-clock-tower', [4224, 4484, -1408, -1152], -512, L.deck, 'chrome', { tags: ['landmark'] }),
  // Screen wall between the fast-line ramp and the tank ramp, so the tank lid is surf-only.
  box('md-gorge-screen-wall', [3584, 4484, 640, 704], -1024, 384, 'screen'),
];

/** Billboard surf ramps across the Signal Gorge. */
const ramps: BrushInput[] = [
  surfRamp('md-big-screen', 3584, L.deck, 0),
  surfRamp('md-tank-billboard', 2304, L.deck, 1216, 'glass'),
  surfRamp('md-tallest-billboard', 3584, 768, -1792),
];

/** Ledges at the bottom of the gate ramps. */
const ledges: BrushInput[] = [
  // Tank lid: 128 above the Low Feed, reached only off the tank billboard.
  slab('md-tank-lid', [3204, 4484, 960, 1472], -384, 'glass', { tags: ['route'] }),
  // Top frame of the tallest billboard, 896 above the Low Feed.
  slab('md-billboard-frame', [4484, 5376, -2048, -1536], 384, 'chrome'),
];

const lowFeed: BrushInput[] = [
  slab('md-low-feed', [4484, 7552, -2048, 1024], L.feed, 'tile', { tags: ['route'] }),
  // Landing under the tank lid's east end.
  slab('md-tank-landing', [4484, 5120, 1024, 1472], L.feed, 'tile'),
  slab('md-south-lot', [6400, 7360, 1024, 2304], L.feed, 'tile'),
  slab('md-north-lot', [5952, 7552, -3712, -2048], L.feed, 'tile'),
  // Sticky-note block: the 64u crouch-jump step in front of the uplink tower.
  box('md-sticky-note-block', [6976, 7552, -384, 384], L.feed, L.feed + 64, 'glossy-plastic', { tags: ['route', 'landmark'] }),
  // CPU-meter skyscraper. Its roof is the uplink deck.
  box('md-cpu-meter-tower', [7552, 8640, -768, 768], L.feed, L.deck, 'glass', { tags: ['landmark'] }),
  box('md-newsroom', [7360, 8128, 1600, 2304], L.feed, L.deck, 'concrete', { tags: ['landmark'] }),
];

/** Walls that make the Low Feed a sunken plaza: up to deck level, open only to the gorge and the sinkhole. */
const feedWalls: BrushInput[] = [
  box('md-feed-wall-south', [5120, 6400, 1024, 1056], L.feed, L.deck, 'glass'),
  box('md-tank-landing-wall-south', [4484, 5152, 1472, 1504], L.feed, L.deck, 'glass'),
  box('md-tank-landing-wall-east', [5120, 5152, 1056, 1472], L.feed, L.deck, 'glass'),
  box('md-south-lot-wall-west', [6368, 6400, 1056, 2336], L.feed, L.deck, 'glass'),
  box('md-south-lot-wall-south', [6400, 7360, 2304, 2336], L.feed, L.deck, 'glass'),
  box('md-feed-wall-east-south', [7552, 7584, 768, 1024], L.feed, L.deck, 'glass'),
  box('md-feed-wall-east-north', [7552, 7584, -3712, -768], L.feed, L.deck, 'glass'),
  box('md-north-lot-wall-north', [5952, 7584, -3744, -3712], L.feed, L.deck, 'glass'),
];

/** Sinkhole: a 768u gap off the Low Feed's north edge, Captain's island 768 below, a drain beside it. */
const sinkhole: BrushInput[] = [
  box('md-captain-island', [4736, 5504, -3712, -2816], -1600, L.island, 'tile'),
  box('md-island-west-wall', [4704, 4736, -3744, -2816], -1600, L.feed, 'concrete'),
  box('md-island-north-wall', [4704, 5952, -3744, -3712], -1600, -256, 'concrete'),
  slab('md-drain', [5504, 5888, -3712, -2816], L.drain, 'metal'),
  // Divider: 256 over the north lot, so nobody climbs down into the drain from outside.
  box('md-drain-divider', [5888, 5952, -3712, -2048], -1600, -256, 'concrete'),
];

/** Run-only catwalks from the uplink roof to the newsroom roof, under cable-tray ceilings. */
const catwalks: BrushInput[] = [
  slab('md-catwalk-1', [8224, 8288, 768, 1056], L.deck, 'metal', { tags: ['route'] }),
  slab('md-catwalk-node-a', [8128, 8384, 1056, 1312], L.deck, 'metal'),
  slab('md-catwalk-2', [7744, 8128, 1152, 1216], L.deck, 'metal', { tags: ['route'] }),
  slab('md-catwalk-node-b', [7488, 7744, 1056, 1312], L.deck, 'metal'),
  slab('md-catwalk-3', [7584, 7648, 1312, 1600], L.deck, 'metal', { tags: ['route'] }),
  box('md-cable-tray-1', [8224, 8288, 768, 1056], 96, 128, 'metal'),
  box('md-cable-tray-2', [7744, 8128, 1152, 1216], 96, 128, 'metal'),
  box('md-cable-tray-3', [7584, 7648, 1312, 1600], 96, 128, 'metal'),
];

/** Render-only silhouettes: desktop gadgets the size of buildings, billboards, orbs. */
const decor: BrushInput[] = [
  // Desktop clock face on the clock tower, and its two hands.
  box('md-clock-face', [4224, 4484, -1536, -1024], L.deck, 512, 'chrome', { solid: false, tags: ['landmark'] }),
  box('md-clock-hand-hour', [4480, 4500, -1290, -1270], 256, 400, 'glossy-plastic', { solid: false }),
  box('md-clock-hand-minute', [4480, 4500, -1290, -1100], 250, 262, 'glossy-plastic', { solid: false }),
  // CPU meter: two glowing bars on the uplink tower, left one fine, right one fine in a different way.
  box('md-cpu-bar-left', [8320, 8448, 512, 640], L.deck, 1024, 'screen', { solid: false, tags: ['landmark'] }),
  box('md-cpu-bar-right', [8512, 8640, 512, 640], L.deck, 896, 'screen', { solid: false, tags: ['landmark'] }),
  // Uplink dish.
  box('md-uplink-mast', [8208, 8240, -16, 16], L.deck, 320, 'chrome', { solid: false, tags: ['landmark'] }),
  { id: 'md-uplink-dish', kind: 'obb', center: [8224, 352, 0], halfExtents: [96, 8, 96], rotation: [0, 0, 30], material: 'chrome', solid: false, tags: ['landmark'] },
  // Sticky note curl on the sticky block, and the giant note behind it.
  { id: 'md-sticky-curl', kind: 'obb', center: [7520, -420, 352], halfExtents: [48, 4, 48], rotation: [0, 45, 30], material: 'glossy-plastic', solid: false },
  box('md-sticky-note-sheet', [7536, 7552, -384, 384], -448, 192, 'glossy-plastic', { solid: false, tags: ['landmark'] }),
  // Photo-slideshow frame on the newsroom roof.
  box('md-slideshow-frame', [7424, 8064, 2272, 2304], L.deck, 448, 'chrome', { solid: false, tags: ['landmark'] }),
  box('md-slideshow-photo', [7456, 8032, 2264, 2272], 32, 416, 'screen', { solid: false }),
  // Billboard faces along Broadcast Avenue.
  box('md-avenue-board-north', [1088, 3008, -328, -320], 96, 576, 'screen', { solid: false, tags: ['landmark'] }),
  box('md-avenue-board-south', [1088, 3520, 320, 328], 96, 352, 'screen', { solid: false }),
  // Headline ticker band wrapping the Headline block.
  box('md-headline-ticker', [1008, 3088, -1040, -304], 512, 576, 'screen', { solid: false, tags: ['landmark'] }),
  // Billboard tank: the angelfish swims in a glass tank over the lid.
  box('md-billboard-tank', [3264, 4352, 1408, 1472], -384, 160, 'glass', { solid: false, tags: ['landmark'] }),
  // Orbs and auras hanging over the streets.
  orb('md-orb-arrival', [256, 320, 640], 64),
  orb('md-orb-avenue-1', [1792, 448, 0], 48),
  orb('md-orb-avenue-2', [2816, 448, 0], 48),
  orb('md-orb-gorge', [4032, 256, -640], 96),
  orb('md-orb-feed-1', [5632, -128, 0], 80),
  orb('md-orb-feed-2', [6656, -64, -1408], 64),
  orb('md-orb-uplink', [8224, 512, 0], 40),
];

export const MD_BRUSHES: BrushInput[] = [...deck, ...buildings, ...ramps, ...ledges, ...lowFeed, ...feedWalls, ...sinkhole, ...catwalks, ...decor];

export const MD_LADDERS: LadderInput[] = [
  ladderX('md-uplink-ladder', 7552, -1, 0, L.feed + 64, L.deck),
  ladderX('md-clock-ladder', 4484, 1, -1280, L.feed, L.deck),
  ladderZ('md-billboard-ladder', -1536, 1, 3328, L.deck, 768),
  ladderX('md-drain-ladder', 5888, -1, -3200, L.drain, -256),
];
