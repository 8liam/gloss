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
const SETTLE_MS = 350;
const WALK_TIMEOUT_MS = 30_000;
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

/** Hold `key`, let the player stop, and return how far it went on the ground plane. */
async function hold(page: Page, key: Key, ms: number = HOLD_MS): Promise<Vec2> {
  const [x0, z0] = await groundAt(page);
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(SETTLE_MS);
  const [x1, z1] = await groundAt(page);
  return [x1 - x0, z1 - z0];
}

const unit = ([x, z]: Vec2): Vec2 => {
  const length = Math.hypot(x, z) || 1;
  return [x / length, z / length];
};

/**
 * Walk to Ada until the HUD offers Talk. The spawn's facing decides which way
 * each key moves, so the walk first measures W and A, then holds whichever
 * key points most toward Ada.
 */
async function walkToAda(page: Page): Promise<void> {
  const prompt = page.getByTestId('hud-prompt');
  const offersTalk = async (): Promise<boolean> => (await prompt.isVisible()) && ((await prompt.textContent()) ?? '').includes('Talk');
  const forward = unit(await hold(page, 'KeyW'));
  const left = unit(await hold(page, 'KeyA'));
  const directions: readonly (readonly [Key, Vec2])[] = [
    ['KeyW', forward],
    ['KeyS', [-forward[0], -forward[1]]],
    ['KeyA', left],
    ['KeyD', [-left[0], -left[1]]],
  ];
  const started = Date.now();
  while (Date.now() - started < WALK_TIMEOUT_MS) {
    if (await offersTalk()) return;
    const [x, z] = await groundAt(page);
    const gap: Vec2 = [ADA.x - x, ADA.z - z];
    const [key] = directions.reduce((best, d) => (d[1][0] * gap[0] + d[1][1] * gap[1] > best[1][0] * gap[0] + best[1][1] * gap[1] ? d : best));
    const distance = Math.hypot(gap[0], gap[1]);
    await hold(page, key, distance > 200 ? HOLD_MS : HOLD_MS / 2);
  }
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
