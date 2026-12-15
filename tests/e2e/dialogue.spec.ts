import { expect, test, type Page } from '@playwright/test';

/**
 * Talk to an NPC with E and answer a dialogue choice, with the mouse and with
 * the keyboard. The only choice in the story is the finale's, so the test
 * seeds a save at the-cloud's server hall checkpoint and walks to Ada.
 */
const SAVE_KEY = 'gloss.save.v1';
const SEED_SAVE = {
  formatVersion: 1,
  bootSeen: true,
  currentArea: 'the-cloud',
  lastCheckpointId: 'cp-server-hall',
  areas: { 'the-cloud': { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} } },
  // Pip's confession plays from a hall trigger and blocks movement; mark it seen so the walk is not interrupted.
  flags: { 'talk-seen:pip-confession': true },
};
/** Ada in the server hall (Source units). The checkpoint is at [14700, y, 0]. */
const ADA = { x: 15050, z: -140 } as const;
/** Holds long enough to span several SwiftShader frames; shorter taps can fall between two samples. */
const HOLD_MS = 450;
/** Ground distance a probe walks before its direction is read. */
const PROBE_UNITS = 48;
/** A leg ends this close to Ada along its own direction; the talk radius is much wider. */
const LEG_SLACK_UNITS = 24;
/** One leg per axis is enough from the checkpoint; the rest absorb a stop against a rack. */
const MAX_LEGS = 6;
const LEG_TIMEOUT_MS = 30_000;
/** Frames between two position reads that must agree before the player counts as stopped. */
const STILL_FRAMES = 3;
const STILL_UNITS = 0.5;
const TALK_LABEL = 'Talk';
const FRAME_TIMEOUT_MS = 90_000;
const CHOICE_ID = 'final-choice';

test.use({
  launchOptions: { args: ['--in-process-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
});
test.describe.configure({ timeout: 180_000 });

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

const player = (page: Page): Promise<readonly number[] | null> => page.evaluate(() => window.__glossPlayer ?? null);

/** Continue the seeded save and wait for the-cloud to render. */
async function continueAtServerHall(page: Page): Promise<void> {
  await page.addInitScript(([key, save]) => localStorage.setItem(key, save), [SAVE_KEY, JSON.stringify(SEED_SAVE)] as const);
  await page.goto('/?fastboot&preset=potato');
  const ui = page.getByTestId('gloss-ui');
  await page.getByRole('button', { name: 'Allow' }).first().click({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(ui).toHaveAttribute('data-current-screen', 'hud');
  await page.waitForFunction(() => (window.__glossFrames ?? 0) >= 3, undefined, { timeout: FRAME_TIMEOUT_MS });
  expect(await page.evaluate(() => window.__glossArea)).toBe('the-cloud');
}

type Key = 'KeyW' | 'KeyS' | 'KeyA' | 'KeyD';
type Vec2 = readonly [number, number];

const groundAt = async (page: Page): Promise<Vec2> => {
  const at = await player(page);
  return [at?.[0] ?? 0, at?.[2] ?? 0];
};

/** Wait until the player stops sliding: two reads STILL_FRAMES rendered frames apart agree. */
async function waitStill(page: Page): Promise<void> {
  for (;;) {
    const before = await groundAt(page);
    const frame = await page.evaluate(() => window.__glossFrames ?? 0);
    await page.waitForFunction((target: number) => (window.__glossFrames ?? 0) >= target, frame + STILL_FRAMES, { timeout: FRAME_TIMEOUT_MS });
    const after = await groundAt(page);
    if (Math.hypot(after[0] - before[0], after[1] - before[1]) < STILL_UNITS) return;
  }
}

/**
 * Hold `key` until the sim reports the player `units` away on the ground plane,
 * then let it stop. Driven by position, not by a clock, so slow frames only make it slower.
 */
async function probe(page: Page, key: Key): Promise<Vec2> {
  const [x0, z0] = await groundAt(page);
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(
      ([x, z, units]) => {
        const at = window.__glossPlayer;
        return !!at && Math.hypot(at[0] - x, at[2] - z) >= units;
      },
      [x0, z0, PROBE_UNITS] as const,
      { timeout: LEG_TIMEOUT_MS },
    );
  } finally {
    await page.keyboard.up(key);
  }
  await waitStill(page);
  const [x1, z1] = await groundAt(page);
  return [x1 - x0, z1 - z0];
}

/** Hold `key` until the player is within LEG_SLACK_UNITS of Ada along `dir`, or the HUD offers Talk. */
async function leg(page: Page, key: Key, dir: Vec2): Promise<void> {
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(
      ({ ada, d, slack, label }) => {
        const prompt = document.querySelector('[data-testid="hud-prompt"]');
        if (prompt?.textContent?.includes(label)) return true;
        const at = window.__glossPlayer;
        return !!at && (ada.x - at[0]) * d[0] + (ada.z - at[2]) * d[1] <= slack;
      },
      { ada: ADA, d: dir, slack: LEG_SLACK_UNITS, label: TALK_LABEL },
      { timeout: LEG_TIMEOUT_MS },
    );
  } finally {
    await page.keyboard.up(key);
  }
  await waitStill(page);
}

const unit = ([x, z]: Vec2): Vec2 => {
  const length = Math.hypot(x, z) || 1;
  return [x / length, z / length];
};

/**
 * Walk to Ada with real keys until the HUD offers Talk. The checkpoint's facing
 * decides which way each key moves, so the walk first probes W and A by
 * distance, then walks one leg per key toward Ada.
 */
async function walkToAda(page: Page): Promise<void> {
  const prompt = page.getByTestId('hud-prompt');
  const offersTalk = async (): Promise<boolean> => (await prompt.isVisible()) && ((await prompt.textContent()) ?? '').includes(TALK_LABEL);
  const forward = unit(await probe(page, 'KeyW'));
  const left = unit(await probe(page, 'KeyA'));
  const directions: readonly (readonly [Key, Vec2])[] = [
    ['KeyW', forward],
    ['KeyS', [-forward[0], -forward[1]]],
    ['KeyA', left],
    ['KeyD', [-left[0], -left[1]]],
  ];
  for (let i = 0; i < MAX_LEGS; i++) {
    if (await offersTalk()) return;
    const [x, z] = await groundAt(page);
    const gap: Vec2 = [ADA.x - x, ADA.z - z];
    const along = (d: Vec2): number => d[0] * gap[0] + d[1] * gap[1];
    const [key, dir] = directions.reduce((best, d) => (along(d[1]) > along(best[1]) ? d : best));
    if (along(dir) <= LEG_SLACK_UNITS) break;
    await leg(page, key, dir);
  }
  if (await offersTalk()) return;
  throw new Error(`never reached Ada; player at ${JSON.stringify(await player(page))}`);
}

/** Press E to talk, then E through the lines until the choice shows. The screen stays on the HUD (no pause). */
async function talkUntilChoice(page: Page): Promise<void> {
  // Interact is sampled per frame like movement, so hold E across a few frames.
  await page.keyboard.down('KeyE');
  await page.waitForTimeout(HOLD_MS);
  await page.keyboard.up('KeyE');
  await expect(page.getByTestId('dialogue')).toBeVisible();
  const option = page.locator('.dialogue__option').first();
  for (let i = 0; i < 40 && !(await option.isVisible()); i++) {
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(150);
  }
  await expect(option).toBeVisible();
  await expect(page.getByTestId('gloss-ui')).toHaveAttribute('data-current-screen', 'hud');
}

const savedChoice = (page: Page): Promise<string | null> =>
  page.evaluate(([key, id]) => (JSON.parse(localStorage.getItem(key) ?? '{}') as { choices?: Record<string, string> }).choices?.[id] ?? null, [SAVE_KEY, CHOICE_ID] as const);

test('talk to Ada with E and pick a choice with the mouse', async ({ page }) => {
  const errors = trackErrors(page);
  await continueAtServerHall(page);
  await walkToAda(page);
  await talkUntilChoice(page);
  await page.locator('.dialogue__option[data-choice-value="archive"]').click();
  await expect.poll(() => savedChoice(page)).toBe('archive');
  expect(errors).toEqual([]);
});

test('talk to Ada with E and pick a choice with the keyboard', async ({ page }) => {
  const errors = trackErrors(page);
  await continueAtServerHall(page);
  await walkToAda(page);
  await talkUntilChoice(page);
  await expect(page.locator('.dialogue__option').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(() => savedChoice(page)).toBe('update');
  expect(errors).toEqual([]);
});
