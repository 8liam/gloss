import { createTestApp } from 'tui';
import { describe, expect, it } from 'vitest';
import { staticLevels } from '../../../src/levels/static-registry';
import { createEmptySave, GHOST_STORE_NAME, SAVE_STORAGE_KEY, type AreaId } from '../../../src/lib/contracts';
import { bearingTo, DISTRICT_ORDER, districtName, listDistricts, lockedExitHint, parseAreaArg } from '../../../src/lib/game';
import { createMemoryStorage, type KeyValueStorage } from '../../../src/lib/persistence';
import { createTerminalStores } from '../../../src/lib/tui/persistence/stores';
import { createGlossApp } from '../../../src/tui/app/app.component';

const COLUMNS = 160;
const ROWS = 48;
const FRAME_MS = 16;
const kittyPress = (code: number): string => `\x1b[${code};1:1u`;
const kittyRelease = (code: number): string => `\x1b[${code};1:3u`;
const KEY_W = 'w'.charCodeAt(0);
/** Arrow keys in the kitty protocol: `CSI 1 ; 1:event letter`. */
const arrowPress = (letter: 'C' | 'D'): string => `\x1b[1;1:1${letter}`;
const arrowRelease = (letter: 'C' | 'D'): string => `\x1b[1;1:3${letter}`;
const ARROW_LEFT = 'D';
const ARROW_RIGHT = 'C';
const AIM_TOLERANCE = 4;
/** Centre (x, z) of lagoon-key's exit trigger to Skyrail Heights. */
const EXIT_SKYRAIL = [2600, 3420] as const;
/** Near the end of each exit pier, past the exit trigger's centre (z 3420) so the walk stops inside it. */
const PIER_END_Z = 3470;
/** cp-dock, then along the sand to the Plaza pier and down it: the gaps between piers are open sea. */
const PATH_DOCK_TO_PLAZA = [
  [2200, 2600],
  [2200, PIER_END_Z],
] as const;
/** From the hut spawn along the boardwalk (two logs to jump), through the dock gate and down the Skyrail pier. From lagoon-key's toDock walkthrough spline. */
const PATH_SPAWN_TO_SKYRAIL = [
  [-3000, 2328],
  [-1300, 2328],
  [1100, 2328],
  [1700, 2250],
  [2600, 2100],
  [2600, 2400],
  [2600, PIER_END_Z],
] as const;
/** How close counts as reaching a path point, Source units. */
const PATH_REACH = 64;
/** Less movement than this over STALL_MS means blocked: jump. */
const STALL_UNITS = 8;
const STALL_MS = 240;
const SPACE = ' '.charCodeAt(0);

type TestApp = ReturnType<typeof createTestApp>;
type Gloss = ReturnType<typeof createGlossApp>;

/** Storage that counts writes per key. */
function countingStorage(): { storage: KeyValueStorage; writes: Map<string, number> } {
  const inner = createMemoryStorage();
  const writes = new Map<string, number>();
  return {
    writes,
    storage: {
      getItem: (key) => inner.getItem(key),
      removeItem: (key) => inner.removeItem(key),
      setItem: (key, value) => {
        writes.set(key, (writes.get(key) ?? 0) + 1);
        inner.setItem(key, value);
      },
    },
  };
}

/** A stored save that continues in lagoon-key at cp-dock, with `unlocked` areas open. */
function seeded(unlocked: readonly AreaId[], storage: KeyValueStorage = createMemoryStorage()) {
  const stores = createTerminalStores(storage);
  const save = createEmptySave();
  save.bootSeen = true;
  save.playtimeSeconds = 1;
  save.currentArea = 'lagoon-key';
  save.lastCheckpointId = 'cp-dock';
  for (const id of ['lagoon-key', ...unlocked] as const) save.areas[id] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
  save.areas['aquarium-plaza'] = { unlocked: unlocked.includes('aquarium-plaza'), restoredPercent: 42, bestTimes: { 'ap-tank-ring': 61.5, other: 75 }, bestDeliveries: {} };
  stores.save.update(() => save);
  return stores;
}

function boot(stores: ReturnType<typeof createTerminalStores>, startArea?: AreaId) {
  const gloss = createGlossApp({ stores, levels: staticLevels, dashGhosts: () => null, onQuit: () => undefined, ...(startArea ? { startArea } : {}) });
  const app = createTestApp({ ...gloss.options, columns: COLUMNS, rows: ROWS });
  return { gloss, app };
}

function run(app: TestApp, ms: number): void {
  for (let t = 0; t < ms; t += FRAME_MS) app.advance(FRAME_MS);
}

const screenText = (app: TestApp): string => app.screen().join('\n');

/** Skip the boot screen and open Districts from the title (Continue, New game, Districts). */
function openDistricts(app: TestApp, gloss: Gloss): void {
  app.advance(1);
  app.press('x');
  app.advance(FRAME_MS);
  expect(gloss.screen()).toBe('title');
  app.press('down');
  app.press('down');
  app.press('enter');
  app.advance(FRAME_MS);
  expect(gloss.screen()).toBe('districts');
}

/** Distinct colours in a grid of cells: a rendered 3D view has many. */
function colourCount(app: TestApp): number {
  const colours = new Set<string>();
  for (let y = 4; y < ROWS - 4; y += 2) {
    for (let x = 0; x < COLUMNS; x += 3) {
      const cell = app.cell(x, y);
      colours.add(`${String(cell.fg)}/${String(cell.bg)}`);
    }
  }
  return colours.size;
}

function aimAt(app: TestApp, gloss: Gloss, x: number, z: number): void {
  for (let t = 0; t < 5000; t += FRAME_MS) {
    const position = gloss.runtime.snapshot()?.player.position ?? [0, 0, 0];
    const target = (Math.atan2(-(x - position[0]), -(z - position[2])) * 180) / Math.PI;
    const delta = ((((target - gloss.runtime.input.yaw + 180) % 360) + 360) % 360) - 180;
    if (Math.abs(delta) < AIM_TOLERANCE) return;
    const arrow = delta > 0 ? ARROW_LEFT : ARROW_RIGHT;
    app.input(arrowPress(arrow));
    app.advance(FRAME_MS);
    app.input(arrowRelease(arrow));
  }
  throw new Error('could not aim');
}

/** Turn toward (x, z) and hold W, in legs, until `done` or out of legs. */
function walkInto(app: TestApp, gloss: Gloss, x: number, z: number, done: () => boolean): void {
  for (let leg = 0; leg < 20 && !done(); leg++) {
    aimAt(app, gloss, x, z);
    app.input(kittyPress(KEY_W));
    for (let t = 0; t < 500 && !done(); t += FRAME_MS) app.advance(FRAME_MS);
    app.input(kittyRelease(KEY_W));
  }
}

/** Walk `points` in order with arrows to turn, W to go and Space when blocked, until `done` or the path ends. */
function walkPath(app: TestApp, gloss: Gloss, points: readonly (readonly [number, number])[], done: () => boolean): void {
  const position = (): readonly number[] => gloss.runtime.snapshot()?.player.position ?? [0, 0, 0];
  for (const [x, z] of points) {
    const reached = (): boolean => {
      const p = position();
      return Math.hypot(x - (p[0] ?? 0), z - (p[2] ?? 0)) < PATH_REACH;
    };
    for (let leg = 0; leg < 40 && !reached() && !done(); leg++) {
      aimAt(app, gloss, x, z);
      app.input(kittyPress(KEY_W));
      let last = position();
      for (let t = 0; t < 500 && !reached() && !done(); t += FRAME_MS) {
        app.advance(FRAME_MS);
        if (t % STALL_MS === 0 && t > 0) {
          const now = position();
          if (Math.hypot((now[0] ?? 0) - (last[0] ?? 0), (now[2] ?? 0) - (last[2] ?? 0)) < STALL_UNITS) {
            app.input(kittyPress(SPACE));
            app.advance(FRAME_MS);
            app.input(kittyRelease(SPACE));
          }
          last = now;
        }
      }
      app.input(kittyRelease(KEY_W));
    }
    if (done()) return;
  }
}

/** Skip boot and pick Continue on the title. */
function continueStory(app: TestApp): void {
  app.advance(1);
  app.press('x');
  app.advance(FRAME_MS);
  app.press('enter');
  run(app, 100);
}

describe('districts data', () => {
  it('lists the six areas in story order with progress from the save', () => {
    const districts = listDistricts(seeded([]).save.get());
    expect(districts.map((d) => d.id)).toEqual([...DISTRICT_ORDER]);
    const plaza = districts.find((d) => d.id === 'aquarium-plaza');
    expect(plaza).toMatchObject({ name: 'Aquarium Plaza', unlocked: false, restoredPercent: 42, bestSeconds: 61.5, unlockQuestTitle: 'First sync of the day' });
    expect(districts.find((d) => d.id === 'lagoon-key')?.unlockQuestTitle).toBeNull();
    for (const d of districts) expect(d.blurb.length).toBeGreaterThan(10);
  });

  it('names the quest that opens a locked area', () => {
    expect(lockedExitHint('skyrail-heights')).toContain('Skyrail Heights');
    expect(lockedExitHint('skyrail-heights')).toContain('"Plaza reboot"');
  });

  it('points the compass with the library yaw convention', () => {
    const target = { x: 0, z: -1000, label: 'north' };
    expect(bearingTo([0, 0, 0], 0, target)).toEqual({ arrow: '↑', metres: 25 });
    expect(bearingTo([0, 0, 0], 90, target).arrow).toBe('→');
    expect(bearingTo([0, 0, 0], -90, target).arrow).toBe('←');
    expect(bearingTo([0, 0, 0], 180, target).arrow).toBe('↓');
  });

  it('parses --area', () => {
    expect(parseAreaArg([])).toEqual({ kind: 'none' });
    expect(parseAreaArg(['--fps', '--area', 'the-cloud'])).toEqual({ kind: 'area', area: 'the-cloud' });
    const unknown = parseAreaArg(['--area', 'atlantis']);
    expect(unknown.kind).toBe('error');
    if (unknown.kind === 'error') {
      expect(unknown.message).toContain('Unknown area "atlantis"');
      for (const id of DISTRICT_ORDER) expect(unknown.message).toContain(id);
    }
    const missing = parseAreaArg(['--area']);
    expect(missing.kind).toBe('error');
    expect(parseAreaArg(['--area', '--fps']).kind).toBe('error');
    expect(parseAreaArg(['--area=the-cloud'])).toEqual({ kind: 'area', area: 'the-cloud' });
    expect(parseAreaArg(['--area=']).kind).toBe('error');
    expect(parseAreaArg(['--area=atlantis']).kind).toBe('error');
  });
});

describe('districts menu', () => {
  it('lists all six areas and starts free roam in the chosen one', () => {
    const { app, gloss } = boot(seeded([]));
    openDistricts(app, gloss);
    const menu = screenText(app);
    for (const id of DISTRICT_ORDER) expect(menu).toContain(districtName(id));
    expect(menu).toContain('42% restored');
    expect(menu).toContain('best 1:01.50');
    expect(menu).toContain('story: locked');
    // Down to Media District, locked in the story, and play it.
    for (let i = 0; i < 4; i++) app.press('down');
    app.advance(FRAME_MS);
    expect(screenText(app)).toContain('Story unlock: finish "');
    app.press('enter');
    run(app, 300);
    expect(gloss.screen()).toBe('playing');
    expect(gloss.runtime.mode).toBe('free-roam');
    expect(gloss.runtime.sim?.level.id).toBe('media-district');
    expect(colourCount(app)).toBeGreaterThan(20);
    const hud = screenText(app);
    expect(hud).toContain('Media District');
    expect(hud).toContain('FREE ROAM');
    // The title card is up on entry and gone after about two seconds.
    expect(hud).toContain('MEDIA DISTRICT');
    run(app, 2200);
    expect(screenText(app)).not.toContain('MEDIA DISTRICT');
  });

  it('goes back to the title with Esc', () => {
    const { app, gloss } = boot(seeded([]));
    openDistricts(app, gloss);
    app.press('escape');
    app.advance(FRAME_MS);
    expect(gloss.screen()).toBe('title');
  });

  it('starts free roam straight away with startArea (--area)', () => {
    const { app, gloss } = boot(seeded([]), 'the-cloud');
    expect(gloss.screen()).toBe('playing');
    run(app, 300);
    expect(gloss.runtime.sim?.level.id).toBe('the-cloud');
    expect(screenText(app)).toContain('The Cloud');
  });

  it('free roam leaves the story save and ghosts untouched', () => {
    const { storage, writes } = countingStorage();
    const stores = seeded([], storage);
    const { app, gloss } = boot(stores);
    // The story runtime settles quest states on the loaded save when the app starts: compare against that.
    const before = structuredClone(stores.save.get());
    writes.clear();
    openDistricts(app, gloss);
    app.press('down');
    app.press('down');
    app.press('enter');
    run(app, 100);
    expect(gloss.runtime.sim?.level.id).toBe('skyrail-heights');
    app.input(kittyPress(KEY_W));
    run(app, 1500);
    app.input(kittyRelease(KEY_W));
    expect(gloss.runtime.session.save.playtimeSeconds).toBeGreaterThan(before.playtimeSeconds);
    // Pause, then Quit to title: both persist in story mode.
    app.press('escape');
    app.advance(FRAME_MS);
    for (let i = 0; i < 3; i++) app.press('down');
    app.press('enter');
    app.advance(FRAME_MS);
    expect(gloss.screen()).toBe('title');
    expect(stores.save.get()).toEqual(before);
    expect(writes.get(SAVE_STORAGE_KEY) ?? 0).toBe(0);
    expect(writes.get(GHOST_STORE_NAME) ?? 0).toBe(0);
    // Continue still resumes the story where it was.
    app.press('enter');
    app.advance(FRAME_MS);
    expect(gloss.runtime.mode).toBe('story');
    expect(gloss.runtime.sim?.level.id).toBe('lagoon-key');
    expect(gloss.runtime.session.isUnlocked('skyrail-heights')).toBe(false);
  });

  it('free roam crosses a pier gate the story keeps locked', () => {
    const { app, gloss } = boot(seeded([]), 'lagoon-key');
    run(app, 100);
    expect(gloss.runtime.mode).toBe('free-roam');
    const crossed = (): boolean => gloss.runtime.sim?.level.id === 'skyrail-heights';
    walkPath(app, gloss, PATH_SPAWN_TO_SKYRAIL, crossed);
    expect(crossed()).toBe(true);
    expect(gloss.runtime.mode).toBe('free-roam');
  });
});

describe('hub exits', () => {
  it('a locked exit shows Pip saying what opens it, and the area does not change', () => {
    const { app, gloss } = boot(seeded([]));
    continueStory(app);
    expect(gloss.runtime.sim?.level.id).toBe('lagoon-key');
    const hinted = (): boolean => gloss.runtime.toasts.some((t) => t.speaker === 'pip' && t.text.includes('Skyrail Heights'));
    walkInto(app, gloss, EXIT_SKYRAIL[0], EXIT_SKYRAIL[1], hinted);
    expect(hinted()).toBe(true);
    run(app, 300);
    expect(gloss.runtime.sim?.level.id).toBe('lagoon-key');
    const screen = screenText(app);
    expect(screen).toContain('Pip: Skyrail Heights is still syncing');
    expect(screen).toContain('Plaza reboot');
  });

  it('an unlocked exit switches area', () => {
    const { app, gloss } = boot(seeded(['aquarium-plaza']));
    continueStory(app);
    expect(gloss.runtime.sim?.level.id).toBe('lagoon-key');
    const arrived = (): boolean => gloss.runtime.sim?.level.id === 'aquarium-plaza';
    walkPath(app, gloss, PATH_DOCK_TO_PLAZA, arrived);
    expect(arrived()).toBe(true);
    expect(gloss.runtime.mode).toBe('story');
  });

  it('labels the pier gates and marks locked ones', () => {
    const { app, gloss } = boot(seeded(['aquarium-plaza']));
    continueStory(app);
    aimAt(app, gloss, EXIT_SKYRAIL[0], EXIT_SKYRAIL[1]);
    run(app, 100);
    const screen = screenText(app);
    expect(screen).toContain('Skyrail Heights [locked]');
    expect(screen).toMatch(/ Aquarium Plaza (?!\[locked\])/);
    // The compass line points at something with a distance.
    expect(screen).toMatch(/[↑↖←↙↓↘→↗] .+ {2}\d+m/);
  });
});
