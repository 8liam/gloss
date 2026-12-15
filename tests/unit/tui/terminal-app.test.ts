import { createTestApp } from 'tui';
import { describe, expect, it } from 'vitest';
import { staticLevels } from '../../../src/levels/static-registry';
import { createEmptySave, type AreaId, type GameEvent } from '../../../src/lib/contracts';
import { createMemoryStorage } from '../../../src/lib/persistence';
import { createTerminalStores } from '../../../src/lib/tui/persistence/stores';
import { createGlossApp } from '../../../src/tui/app/app.component';
import { bootSeconds } from '../../../src/tui/boot/boot.component';

const COLUMNS = 160;
const ROWS = 48;
const FRAME_MS = 16;
/** Kitty keyboard protocol press and release, so a key stays held between frames. */
const kittyPress = (code: number): string => `\x1b[${code};1:1u`;
const kittyRelease = (code: number): string => `\x1b[${code};1:3u`;
const KEY_W = 'w'.charCodeAt(0);
const KEY_E = 'e'.charCodeAt(0);
const KEY_J = 'j'.charCodeAt(0);
const KEY_L = 'l'.charCodeAt(0);
/** Close enough, in degrees, when turning toward a target with the look keys. */
const AIM_TOLERANCE = 4;
/** Centre (x, z) of lagoon-key's exit trigger to Skyrail Heights. */
const EXIT_SKYRAIL = [2600, 3420] as const;

type TestApp = ReturnType<typeof createTestApp>;
type Gloss = ReturnType<typeof createGlossApp>;

/** A stored save that continues in `area` at `checkpoint`, with `unlocked` areas open. */
function seededStores(area: AreaId, checkpoint: string, unlocked: readonly AreaId[]) {
  const stores = createTerminalStores(createMemoryStorage());
  const save = createEmptySave();
  save.bootSeen = true;
  save.playtimeSeconds = 1;
  save.currentArea = area;
  save.lastCheckpointId = checkpoint;
  for (const id of [area, ...unlocked]) save.areas[id] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
  stores.save.update(() => save);
  return stores;
}

function boot(stores = createTerminalStores(createMemoryStorage())) {
  const gloss = createGlossApp({ stores, levels: staticLevels, dashGhosts: () => null, onQuit: () => undefined });
  const app = createTestApp({ ...gloss.options, columns: COLUMNS, rows: ROWS });
  return { stores, gloss, app };
}

/** Advance in frame-sized steps, as a 60 fps terminal would. */
function run(app: ReturnType<typeof createTestApp>, ms: number): void {
  for (let t = 0; t < ms; t += FRAME_MS) app.advance(FRAME_MS);
}

/** Turn with the J and L look keys until the view faces world point (x, z). Library yaw: 0 is -Z, positive turns toward -X. */
function aimAt(app: TestApp, gloss: Gloss, x: number, z: number): void {
  for (let t = 0; t < 5000; t += FRAME_MS) {
    const position = gloss.runtime.snapshot()?.player.position ?? [0, 0, 0];
    const target = (Math.atan2(-(x - position[0]), -(z - position[2])) * 180) / Math.PI;
    const delta = ((((target - gloss.runtime.input.yaw + 180) % 360) + 360) % 360) - 180;
    if (Math.abs(delta) < AIM_TOLERANCE) return;
    // J (yaw left) raises yaw, L lowers it.
    const key = delta > 0 ? KEY_J : KEY_L;
    app.input(kittyPress(key));
    app.advance(FRAME_MS);
    app.input(kittyRelease(key));
  }
  throw new Error('could not aim');
}

/** Boot a save with Continue: skip the boot screen, then Enter on Continue. */
function continueGame(app: TestApp, gloss: Gloss): void {
  app.advance(1);
  app.press('x');
  app.advance(FRAME_MS);
  expect(gloss.screen()).toBe('title');
  app.press('enter');
  app.advance(FRAME_MS);
  expect(gloss.screen()).toBe('playing');
}

/** Boot, accept the consent prompt, pick New game. */
function newGame(app: ReturnType<typeof createTestApp>, gloss: ReturnType<typeof createGlossApp>): void {
  app.advance(1);
  expect(app.screen().join('\n')).toContain('Halcyon OS Ultimate Home Premium Basic Edition');
  app.advance(bootSeconds() * 1000 + FRAME_MS);
  expect(gloss.screen()).toBe('consent');
  const screen = app.screen().join('\n');
  expect(screen.match(/Allow/g)?.length).toBeGreaterThanOrEqual(2);
  app.press('enter');
  app.advance(FRAME_MS);
  expect(gloss.screen()).toBe('title');
  expect(app.screen().join('\n')).toContain('New game');
  app.press('enter');
  app.advance(FRAME_MS);
  expect(gloss.screen()).toBe('playing');
}

describe('terminal app', () => {
  it('boots to the title, starts a new game and renders lagoon-key', () => {
    const { app, gloss, stores } = boot();
    newGame(app, gloss);
    run(app, 200);
    expect(gloss.runtime.sim?.level.id).toBe('lagoon-key');
    expect(stores.save.get().bootSeen).toBe(true);
    // The view is half-block pixels in many colours, with the HUD over it.
    const colours = new Set<string>();
    for (let y = 4; y < ROWS - 4; y += 2) {
      for (let x = 0; x < COLUMNS; x += 3) {
        const cell = app.cell(x, y);
        colours.add(`${String(cell.fg)}/${String(cell.bg)}`);
      }
    }
    expect(colours.size).toBeGreaterThan(20);
    expect(app.screen().join('\n')).toContain('Gloss');
    expect(app.screen().join('\n')).toContain('Lagoon Key');
  });

  it('moves the player while W is held', () => {
    const { app, gloss } = boot();
    newGame(app, gloss);
    run(app, 100);
    const start = gloss.runtime.snapshot()?.player.position ?? [0, 0, 0];
    app.input(kittyPress(KEY_W));
    run(app, 600);
    app.input(kittyRelease(KEY_W));
    const moved = gloss.runtime.snapshot()?.player.position ?? start;
    // Spawn faces east (yaw -90): forward is +X.
    expect(moved[0] - start[0]).toBeGreaterThan(80);
    expect(Math.abs(moved[2] - start[2])).toBeLessThan(5);
  });

  it('opens a dialogue when E is pressed next to an NPC', () => {
    const { app, gloss } = boot();
    newGame(app, gloss);
    run(app, 100);
    const runtime = gloss.runtime;
    const ada = runtime.sim?.level.entities.find((e) => e.id === 'npc-ada');
    const start = runtime.snapshot()?.player.position;
    expect(ada && start).toBeTruthy();
    if (!ada || !start) return;
    // Turn to face Ada with the look keys, then walk until she is in reach, re-aiming as she gets close.
    for (let leg = 0; leg < 6 && runtime.session.nearbyInteractable()?.entityId !== 'npc-ada'; leg++) {
      aimAt(app, gloss, ada.position[0], ada.position[2]);
      app.input(kittyPress(KEY_W));
      for (let t = 0; t < 500 && runtime.session.nearbyInteractable()?.entityId !== 'npc-ada'; t += FRAME_MS) app.advance(FRAME_MS);
      app.input(kittyRelease(KEY_W));
    }
    run(app, 300);
    expect(runtime.session.nearbyInteractable()?.entityId).toBe('npc-ada');
    expect(app.screen().join('\n')).toContain('[E] Talk');
    app.input(kittyPress(KEY_E));
    run(app, 100);
    app.input(kittyRelease(KEY_E));
    run(app, 50);
    expect(runtime.session.dialogue()?.id).toBe('ada-wake-up');
    const screen = app.screen().join('\n');
    expect(screen).toContain('Ada');
    expect(screen).toMatch(/Enter \/ E {2}(next|close)/);
  });

  it('pauses with Esc and Minimize only makes Pip comment', () => {
    const { app, gloss } = boot();
    newGame(app, gloss);
    run(app, 100);
    app.press('escape');
    run(app, 50);
    expect(gloss.screen()).toBe('paused');
    expect(app.screen().join('\n')).toContain('Minimize');
    app.press('down');
    app.press('down');
    app.press('enter');
    run(app, 50);
    expect(gloss.screen()).toBe('paused');
    expect(gloss.runtime.toasts.some((toast) => toast.speaker === 'pip')).toBe(true);
    app.press('escape');
    run(app, 50);
    expect(gloss.screen()).toBe('playing');
  });

  it('quits to the title with Continue, and skips the consent prompt on the next run', () => {
    const first = boot();
    newGame(first.app, first.gloss);
    run(first.app, 300);
    first.app.press('escape');
    first.app.advance(FRAME_MS);
    for (let i = 0; i < 3; i++) first.app.press('down');
    first.app.press('enter');
    first.app.advance(FRAME_MS);
    expect(first.gloss.screen()).toBe('title');
    expect(first.app.screen().join('\n')).toContain('Continue');
    expect(first.stores.save.get().playtimeSeconds).toBeGreaterThan(0);

    const stores = createTerminalStores(createMemoryStorage());
    stores.save.update(() => first.stores.save.get());
    const gloss = createGlossApp({ stores, levels: staticLevels, dashGhosts: () => null, onQuit: () => undefined });
    const app = createTestApp({ ...gloss.options, columns: COLUMNS, rows: ROWS });
    app.advance(1);
    expect(app.screen().join('\n')).toContain('Press any key to skip');
    app.press('x');
    app.advance(FRAME_MS);
    expect(gloss.screen()).toBe('title');
    app.press('enter');
    app.advance(FRAME_MS);
    expect(gloss.screen()).toBe('playing');
    expect(gloss.runtime.sim?.level.id).toBe('lagoon-key');
  });

  it('makes a dialogue choice with the keys, and Up/Down do not pitch the view meanwhile', () => {
    const stores = seededStores('lagoon-key', 'cp-dock', []);
    const { app, gloss } = boot(stores);
    continueGame(app, gloss);
    run(app, 100);
    const events: GameEvent[] = [];
    gloss.runtime.session.bus.onAny((event) => void events.push(event));
    // The final council is the story's only choice; open it as the story would, then play it with keys.
    expect(gloss.runtime.session.story.startDialogue('final-council')).toBe(true);
    run(app, 50);
    const lines = gloss.runtime.dialogue()?.count ?? 0;
    expect(lines).toBeGreaterThan(1);
    for (let i = 1; i < lines; i++) {
      app.press('enter');
      run(app, 50);
    }
    expect(gloss.runtime.dialogue()?.choice?.choiceId).toBe('final-choice');
    const pitch = gloss.runtime.input.pitch;
    app.press('down');
    run(app, 300);
    expect(gloss.runtime.input.pitch).toBe(pitch);
    app.press('enter');
    run(app, 50);
    const made = events.find((event) => event.type === 'choice/made');
    expect(made).toEqual({ type: 'choice/made', choiceId: 'final-choice', option: 'update' });
    expect(gloss.runtime.session.save.choices['final-choice']).toBe('update');
  });

  it('loads the next area when the player walks into an area exit', () => {
    // The Skyrail Heights exit is about 800 units south of cp-dock: turn to it with the look keys and walk in.
    const stores = seededStores('lagoon-key', 'cp-dock', ['skyrail-heights']);
    const { app, gloss } = boot(stores);
    continueGame(app, gloss);
    run(app, 100);
    expect(gloss.runtime.sim?.level.id).toBe('lagoon-key');
    for (let leg = 0; leg < 20 && gloss.runtime.sim?.level.id === 'lagoon-key'; leg++) {
      aimAt(app, gloss, EXIT_SKYRAIL[0], EXIT_SKYRAIL[1]);
      app.input(kittyPress(KEY_W));
      for (let t = 0; t < 500 && gloss.runtime.sim?.level.id === 'lagoon-key'; t += FRAME_MS) app.advance(FRAME_MS);
      app.input(kittyRelease(KEY_W));
    }
    expect(gloss.runtime.sim?.level.id).toBe('skyrail-heights');
    run(app, 100);
    expect(app.screen().join('\n')).toContain('Skyrail');
  });

  it('respawns at the last checkpoint on R', () => {
    const { app, gloss } = boot();
    newGame(app, gloss);
    run(app, 100);
    const start = gloss.runtime.snapshot()?.player.position ?? [0, 0, 0];
    app.input(kittyPress(KEY_W));
    run(app, 600);
    app.input(kittyRelease(KEY_W));
    run(app, 100);
    const away = gloss.runtime.snapshot()?.player.position ?? start;
    expect(Math.abs(away[0] - start[0])).toBeGreaterThan(80);
    app.press('r');
    run(app, 50);
    const back = gloss.runtime.snapshot()?.player.position ?? away;
    expect(Math.abs(back[0] - start[0])).toBeLessThan(5);
    expect(Math.abs(back[2] - start[2])).toBeLessThan(5);
  });

  it('stops sim time while paused with Esc and resumes it with Esc', () => {
    const { app, gloss } = boot();
    newGame(app, gloss);
    run(app, 100);
    app.press('escape');
    app.advance(FRAME_MS);
    expect(gloss.screen()).toBe('paused');
    const tick = gloss.runtime.snapshot()?.tick ?? -1;
    run(app, 1000);
    expect(gloss.runtime.snapshot()?.tick).toBe(tick);
    app.press('escape');
    run(app, 500);
    expect(gloss.screen()).toBe('playing');
    expect(gloss.runtime.snapshot()?.tick ?? 0).toBeGreaterThan(tick + 16);
  });
});
