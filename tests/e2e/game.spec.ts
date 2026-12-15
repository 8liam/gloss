import { expect, test, type Page } from '@playwright/test';

/** Area ids, as `?area=` takes them. Kept literal so the spec does not import game code. */
const AREAS = ['lagoon-key', 'aquarium-plaza', 'skyrail-heights', 'greenhouse-arcology', 'media-district', 'the-cloud'] as const;
const MIN_FRAMES = 3;
/** SwiftShader compiles shaders slowly; Dash's ghost is generated on the first entry to an area. */
const FRAME_TIMEOUT_MS = 90_000;
/** Hold at least this long, and keep holding up to the max while the player has not moved far enough (slow frames under load). */
const HOLD_MS = 3_000;
const MAX_HOLD_MS = 20_000;
/** Source units the player must get from the start while holding W and jumping. Some spawns face a wall within a few metres. */
const MIN_MOVED = 16;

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

async function waitFrames(page: Page, min: number): Promise<void> {
  await page.waitForFunction((n: number) => (window.__glossFrames ?? 0) >= n, min, { timeout: FRAME_TIMEOUT_MS });
}

const player = (page: Page): Promise<readonly number[] | null> => page.evaluate(() => window.__glossPlayer ?? null);

/** Hold W and jump for a few seconds with the real keyboard, and return the furthest the player got from the start. */
async function runForward(page: Page): Promise<number> {
  const start = await player(page);
  if (!start) return 0;
  let furthest = 0;
  await page.keyboard.down('KeyW');
  const started = Date.now();
  while (Date.now() - started < HOLD_MS || (furthest <= MIN_MOVED && Date.now() - started < MAX_HOLD_MS)) {
    await page.keyboard.down('Space');
    await page.waitForTimeout(120);
    await page.keyboard.up('Space');
    await page.waitForTimeout(240);
    const now = await player(page);
    if (now) furthest = Math.max(furthest, Math.hypot((now[0] ?? 0) - (start[0] ?? 0), (now[1] ?? 0) - (start[1] ?? 0), (now[2] ?? 0) - (start[2] ?? 0)));
  }
  await page.keyboard.up('KeyW');
  return furthest;
}

for (const area of AREAS) {
  test(`free roam in ${area}: renders, moves, no errors`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(`/?area=${area}&preset=potato`);
    await waitFrames(page, MIN_FRAMES);
    expect(await page.evaluate(() => window.__glossArea)).toBe(area);
    const framesBefore = await page.evaluate(() => window.__glossFrames ?? 0);
    const moved = await runForward(page);
    expect(await page.evaluate(() => window.__glossFrames ?? 0)).toBeGreaterThan(framesBefore);
    expect(moved).toBeGreaterThan(MIN_MOVED);
    expect(errors).toEqual([]);
  });
}

test('free roam on the forced WebGL2 backend', async ({ page }) => {
  const errors = trackErrors(page);
  const backends: string[] = [];
  page.on('console', (msg) => {
    const match = /\[gloss\] renderer backend: (webgpu|webgl2)/.exec(msg.text());
    if (match?.[1]) backends.push(match[1]);
  });
  await page.goto('/?area=lagoon-key&webgl&preset=potato');
  await waitFrames(page, MIN_FRAMES);
  expect(await runForward(page)).toBeGreaterThan(MIN_MOVED);
  expect(backends).toEqual(['webgl2']);
  expect(errors).toEqual([]);
});

test('boot, title, new game, hub', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/?fastboot&preset=potato');
  const ui = page.getByTestId('gloss-ui');
  // First run: the double Allow prompt. Either button continues.
  await page.getByRole('button', { name: 'Allow' }).first().click({ timeout: 30_000 });
  await expect(ui).toHaveAttribute('data-current-screen', 'title');
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(ui).toHaveAttribute('data-current-screen', 'hud');
  await waitFrames(page, MIN_FRAMES);
  expect(await page.evaluate(() => window.__glossArea)).toBe('lagoon-key');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gloss.save.v1') ?? 'null') as { bootSeen?: boolean; currentArea?: string } | null);
  expect(saved?.bootSeen).toBe(true);
  expect(saved?.currentArea).toBe('lagoon-key');
  await expect(page.getByTestId('hud-objective')).toBeVisible();
  // Pause and resume from the keyboard (no pointer lock in headless, so Escape reaches the page).
  await page.keyboard.press('Escape');
  await expect(ui).toHaveAttribute('data-current-screen', 'pause');
  await page.keyboard.press('Escape');
  await expect(ui).toHaveAttribute('data-current-screen', 'hud');
  expect(errors).toEqual([]);
});

test('title Districts starts free roam without touching the story save', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/?fastboot&preset=potato');
  await page.getByRole('button', { name: 'Allow' }).first().click({ timeout: 30_000 });
  const before = await page.evaluate(() => localStorage.getItem('gloss.save.v1'));
  await page.getByRole('button', { name: 'Districts' }).click();
  await page.locator('.title__district[data-area="skyrail-heights"]').click();
  await waitFrames(page, MIN_FRAMES);
  expect(await page.evaluate(() => window.__glossArea)).toBe('skyrail-heights');
  expect(await page.evaluate(() => localStorage.getItem('gloss.save.v1'))).toBe(before);
  expect(errors).toEqual([]);
});
