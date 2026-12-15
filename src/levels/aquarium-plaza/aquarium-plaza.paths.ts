import { AP_FLATTENERS, AP_PARS } from './aquarium-plaza.config';
import type { RouteInput, SplineInput } from './aquarium-plaza.types';

const H = AP_FLATTENERS.hover;

/**
 * Splines: designed lines (routes), walkthrough legs (`wt-*`) and Flattener
 * patrols. Points sit at foot height plus 8. A ladder is two points straight
 * above each other.
 */

/** The intended speedrun line: pier, tube, slide, shark-pool chain, east landing, plaza, flattened quarter, fountain. */
const FAST_LINE: SplineInput = {
  id: 'ap-fast-line',
  points: [
    [-300, 1032, -1000],
    [2000, 1032, -1000],
    [3400, 910, -1000],
    [3800, 776, -1000],
    [4200, 720, -1000],
    [5600, 500, -1050],
    [7200, 300, -1050],
    [7800, 8, -900],
    [8200, 8, -300],
    [7800, 8, 250],
    [600, 8, 250],
    [200, 8, 800],
    [600, 8, 1400],
    [2600, 8, 1400],
    [3300, 8, 1300],
  ],
};

/** Kiosk refill: café terrace to the water-drop kiosk by the fountain. */
const KIOSK_LINE: SplineInput = {
  id: 'ap-kiosk-refill-line',
  points: [
    [8300, 8, 300],
    [8300, 8, 900],
    [7400, 8, 640],
    [4700, 8, 640],
    [4500, 8, 1010],
    [4000, 8, 1010],
  ],
};

/** Tank ring: off the jellyfish-tank roof, three slides around it, back to the ladder. */
const TANK_RING: SplineInput = {
  id: 'ap-tank-ring',
  points: [
    [5680, 1096, 1400],
    [5760, 1096, 1150],
    [5900, 1060, 980],
    [6800, 960, 930],
    [7050, 760, 1180],
    [7050, 620, 2400],
    [6800, 520, 2650],
    [5200, 420, 2650],
    [4950, 8, 2550],
    [5100, 8, 1900],
    [5450, 8, 1400],
  ],
};

/** Clownfish gate: climb the lifeguard tower, surf the slide onto the flattened tank. */
const GATE_CLOWNFISH: SplineInput = {
  id: 'ap-gate-clownfish',
  points: [
    [-550, 8, 2200],
    [-550, 8, 2380],
    [-550, 528, 2380],
    [-550, 520, 2470],
    [-420, 520, 2550],
    [-300, 480, 2550],
    [700, 400, 2480],
    [950, 232, 2500],
    [1150, 232, 2520],
  ],
};

/** Weather gate: climb the weather tower, surf the roof curve onto the shark tank. */
const GATE_WEATHER: SplineInput = {
  id: 'ap-gate-weather',
  points: [
    [8050, 8, 900],
    [8050, 8, 1180],
    [8050, 656, 1180],
    [8050, 648, 1300],
    [8050, 600, 1600],
    [8050, 480, 2200],
    [8000, 328, 2400],
    // Past the gadget, so a run that ends at the finish gate has already picked it up.
    [8000, 328, 2760],
  ],
};

/** Bubble gate: up the diving-board ramp, curve round the pillar through the bubble column, land on the lily pad. */
const GATE_BUBBLE: SplineInput = {
  id: 'ap-gate-bubble',
  points: [
    [2200, 8, 1500],
    [2700, 8, 1500],
    [3400, 584, 1500],
    [3780, 584, 1500],
    [3960, 560, 1650],
    [4110, 480, 1650],
    [4170, 400, 1470],
    [4380, 40, 1500],
  ],
};

/** Tetra gate: run at the bench, crouch-jump into the duct mouth. */
const GATE_TETRA: SplineInput = {
  id: 'ap-gate-tetra',
  points: [
    [4000, 8, 2000],
    [4000, 8, 2400],
    [4000, 24, 2500],
    [4000, 90, 2680],
    [4000, 90, 2750],
  ],
};

const PATROLS: SplineInput[] = [
  {
    // Round the flattened clownfish tank, where Mika's fish waits.
    id: 'patrol-clownfish-tank',
    closed: true,
    points: [
      [1300, H, 2300],
      [1900, H, 2300],
      [1900, H, 2750],
      [1300, H, 2750],
    ],
  },
  {
    // Beside the fast line's cut through the west half of the quarter.
    id: 'patrol-quarter-west',
    points: [
      [60, H, 900],
      [460, H, 1500],
    ],
  },
  {
    // Beside the fast line's long run along z 250.
    id: 'patrol-plaza-north',
    points: [
      [4600, H, 420],
      [5800, H, 420],
    ],
  },
  {
    // Across the east half, by the flattened mid tank.
    id: 'patrol-quarter-east',
    points: [
      [1650, H, 950],
      [1650, H, 1250],
    ],
  },
];

/** Walkthrough legs (`wt-*`). Each starts where the one before it ends. */
const WALKTHROUGH: SplineInput[] = [
  { id: 'wt-arrival', points: [[-300, 1032, -1000], [400, 1032, -1000], [600, 1032, -1080]] },
  {
    id: 'wt-descent',
    points: [
      [600, 1032, -1080],
      [1000, 1032, -1000],
      [2000, 1032, -1000],
      [3400, 910, -1000],
      [3800, 776, -1000],
      [4200, 720, -1000],
      [5600, 500, -1050],
      [7200, 300, -1050],
      [7800, 8, -900],
      [8200, 8, -300],
      [7800, 8, 250],
      [2600, 8, 250],
      [2300, 8, 700],
    ],
  },
  {
    // Inward spiral over the flattened quarter, then one pass along the south tanks.
    // Runs slow down into each corner and hop again after it: slower runs paint wider.
    id: 'wt-restore',
    points: [
      [2300, 8, 700],
      [2250, 8, 800],
      [1850, 8, 800],
      [-380, 8, 800],
      [-650, 8, 1100],
      [-650, 8, 1500],
      [-650, 8, 2050],
      [-250, 8, 2050],
      [2250, 8, 2050],
      [2250, 8, 1700],
      [2250, 8, 1100],
      [1850, 8, 1100],
      [-350, 8, 1100],
      [-350, 8, 1450],
      [-350, 8, 1800],
      [50, 8, 1800],
      [1950, 8, 1800],
      [1950, 8, 1400],
      [1550, 8, 1400],
      [0, 8, 1400],
      [100, 8, 1600],
      [500, 8, 1600],
      [1800, 8, 1600],
      [1700, 8, 2450],
      [1500, 8, 2950],
      [-500, 8, 2950],
      [-750, 8, 2800],
      [-750, 8, 2300],
      [-500, 8, 2230],
      [1300, 8, 2230],
    ],
  },
  { id: 'wt-meet-mika', points: [[1300, 8, 2230], [2300, 8, 1700], [2600, 8, 1150], [3480, 8, 1000]] },
  { id: 'wt-to-lifeguard', points: [[3480, 8, 1000], [2600, 8, 1100], [-300, 8, 1100], [-550, 8, 1700], [-550, 8, 2200]] },
  { id: 'wt-to-bench', points: [[1150, 232, 2520], [1300, 8, 2520], [2300, 8, 2450], [3000, 8, 2200], [4000, 8, 2000]] },
  {
    id: 'wt-to-cafe',
    points: [
      [4000, 90, 2740],
      [4000, 90, 2560],
      [4000, 8, 2350],
      [5000, 8, 2150],
      [7600, 8, 2150],
      [7600, 8, 1000],
      [7800, 8, 300],
      [8300, 8, 250],
    ],
  },
  { id: 'wt-to-dash', points: [[4000, 8, 1010], [4500, 8, 1010], [4900, 8, 1400], [5250, 8, 1400]] },
  { id: 'wt-ring-climb', points: [[5250, 8, 1400], [5300, 8, 1400], [5582, 8, 1400], [5582, 1104, 1400], [5760, 1096, 1400]] },
  { id: 'wt-to-board', points: [[5450, 8, 1400], [5100, 8, 1900], [4600, 8, 2100], [3000, 8, 2150], [2100, 8, 1850], [1950, 8, 1550], [2200, 8, 1500]] },
  { id: 'wt-to-weather', points: [[4380, 40, 1500], [4600, 8, 1500], [5100, 8, 600], [7700, 8, 500], [8050, 8, 700], [8050, 8, 900]] },
  {
    id: 'wt-back-to-fountain',
    points: [
      // Hop height above the roof, so a player still bouncing off the gate counts as at the start.
      [8000, 360, 2760],
      [7500, 8, 2450],
      [7300, 8, 2150],
      [4600, 8, 2050],
      [2700, 8, 2000],
      [2700, 8, 1100],
      [3480, 8, 1000],
    ],
  },
  {
    // Hop the flattened quarter's outer edges that the spiral leaves grey: along the south tank wall, then the north strip.
    // Fountain to fountain. The way north passes east of the clownfish tank, clear of the slide's underside.
    // The north pass stays east of x -450 so it never enters the ferry-dock exit.
    id: 'wt-repaint-edges',
    points: [
      [3480, 8, 1000],
      [2700, 8, 1150],
      [2700, 8, 2450],
      [2300, 8, 2650],
      [1900, 8, 2700],
      [1850, 8, 3130],
      [-650, 8, 3130],
      [-650, 8, 2880],
      [1300, 8, 2880],
      [1300, 8, 1350],
      [1100, 8, 1150],
      [-250, 8, 1150],
      [-420, 8, 950],
      [-420, 8, 700],
      [-250, 8, 540],
      [1400, 8, 540],
      [2350, 8, 560],
      [2700, 8, 700],
      [3480, 8, 1000],
    ],
  },
  // The playthrough driver's way home: `exit-<area>` is its authored path to the area-exit trigger.
  { id: 'exit-lagoon-key', points: [[3480, 8, 1000], [2600, 8, 300], [-600, 8, 250], [-760, 8, 250]] },
];

export const splines: SplineInput[] = [FAST_LINE, KIOSK_LINE, TANK_RING, GATE_CLOWNFISH, GATE_WEATHER, GATE_BUBBLE, GATE_TETRA, ...WALKTHROUGH, ...PATROLS];

export const routes: RouteInput[] = [
  { id: 'ap-fast-line', kind: 'fast-line', splineId: FAST_LINE.id, parSeconds: AP_PARS.fastLine },
  { id: 'ap-kiosk-refill', kind: 'delivery', splineId: KIOSK_LINE.id, parSeconds: AP_PARS.kioskRefill },
  { id: 'ap-tank-ring', kind: 'time-trial', splineId: TANK_RING.id, parSeconds: AP_PARS.tankRing },
  {
    id: 'ap-gate-clownfish',
    kind: 'time-trial',
    splineId: GATE_CLOWNFISH.id,
    parSeconds: AP_PARS.clownfishGate,
    hints: [
      { at: 0, action: 'release-jump' },
      { at: 3, action: 'hold-jump' },
    ],
  },
  {
    id: 'ap-gate-weather',
    kind: 'time-trial',
    splineId: GATE_WEATHER.id,
    parSeconds: AP_PARS.weatherGate,
    hints: [
      { at: 0, action: 'release-jump' },
      { at: 3, action: 'hold-jump' },
    ],
  },
  {
    id: 'ap-gate-bubble',
    kind: 'time-trial',
    splineId: GATE_BUBBLE.id,
    parSeconds: AP_PARS.bubbleGate,
    hints: [
      { at: 2, action: 'release-jump' },
      { at: 3, action: 'jump' },
    ],
  },
  {
    id: 'ap-gate-tetra',
    kind: 'time-trial',
    splineId: GATE_TETRA.id,
    parSeconds: AP_PARS.tetraGate,
    hints: [
      { at: 0, action: 'release-jump' },
      { at: 2, action: 'crouch-jump' },
    ],
  },
];
