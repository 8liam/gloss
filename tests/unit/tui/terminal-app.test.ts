import { createTestApp } from 'tui';
import { describe, expect, it } from 'vitest';
import { staticLevels } from '../../../src/levels/static-registry';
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

function boot() {
  const stores = createTerminalStores(createMemoryStorage());
  const gloss = createGlossApp({ stores, levels: staticLevels, dashGhosts: () => null, onQuit: () => undefined });
  const app = createTestApp({ ...gloss.options, columns: COLUMNS, rows: ROWS });
  return { stores, gloss, app };
}

/** Advance in frame-sized steps, as a 60 fps terminal would. */
function run(app: ReturnType<typeof createTestApp>, ms: number): void {
  for (let t = 0; t < ms; t += FRAME_MS) app.advance(FRAME_MS);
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
    // Face Ada (library yaw: 0 is -Z, positive turns toward -X), then walk until she is in reach.
    const dx = ada.position[0] - start[0];
    const dz = ada.position[2] - start[2];
    runtime.input.sync((Math.atan2(-dx, -dz) * 180) / Math.PI, 0);
    app.input(kittyPress(KEY_W));
    for (let t = 0; t < 3000 && runtime.session.nearbyInteractable()?.entityId !== 'npc-ada'; t += FRAME_MS) app.advance(FRAME_MS);
    app.input(kittyRelease(KEY_W));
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
});
