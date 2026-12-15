import { expect, test, type Page } from '@playwright/test';
import type { AudioLabHook } from '../../src/lib/audio/lab/lab.types';

test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } });

const LAB = '/audio-lab.html';
/**
 * Some headless hosts never fire requestAnimationFrame, which stalls
 * Playwright's "stable" check. These are plain static buttons, so skip it.
 */
const CLICK = { force: true } as const;

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

async function waitForHook(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__glossAudioLab !== undefined);
}

test('audio lab loads with no console errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(LAB);
  await waitForHook(page);
  await expect(page.getByRole('heading', { name: 'GLOSS audio lab' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('startup chime renders non-silent audio', async ({ page }) => {
  await page.goto(LAB);
  await waitForHook(page);
  const rms = await page.evaluate(async () => {
    const hook: AudioLabHook | undefined = window.__glossAudioLab;
    if (!hook) throw new Error('lab hook missing');
    return hook.renderChimeRms();
  });
  expect(Number.isFinite(rms)).toBe(true);
  expect(rms).toBeGreaterThan(0.01);
});

test('stacked chimes stay below full scale through the master limiter', async ({ page }) => {
  await page.goto(LAB);
  await waitForHook(page);
  const peaks = await page.evaluate(async () => {
    const hook: AudioLabHook | undefined = window.__glossAudioLab;
    if (!hook) throw new Error('lab hook missing');
    return { single: await hook.renderChimeMasterPeak(1), stacked: await hook.renderChimeMasterPeak(8) };
  });
  expect(peaks.single).toBeGreaterThan(0.01);
  expect(peaks.stacked).toBeGreaterThan(0.01);
  expect(peaks.stacked).toBeLessThan(1);
});

test('every sfx and every area score render non-silent audio, glossy and flat', async ({ page }) => {
  await page.goto(LAB);
  await waitForHook(page);
  const result = await page.evaluate(async () => {
    const hook: AudioLabHook | undefined = window.__glossAudioLab;
    if (!hook) throw new Error('lab hook missing');
    const sfx: Record<string, number> = {};
    for (const id of hook.sfxIds) sfx[id] = await hook.renderSfxPeak(id);
    const score: Record<string, number> = {};
    for (const area of hook.areaIds) {
      score[`${area}:gloss`] = await hook.renderScoreRms(area, 0);
      score[`${area}:flat`] = await hook.renderScoreRms(area, 1);
    }
    return { sfx, score };
  });
  for (const [id, peak] of Object.entries(result.sfx)) {
    expect(peak, id).toBeGreaterThan(0.01);
  }
  for (const [id, rms] of Object.entries(result.score)) {
    expect(rms, id).toBeGreaterThan(0.002);
  }
});

test('live playback through every button raises no errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(LAB);
  await waitForHook(page);
  await page.locator('[data-testid="unlock"]').click(CLICK);
  await expect(page.getByText('Audio running')).toBeVisible();
  const buttons = page.locator('button[data-testid]');
  const count = await buttons.count();
  for (let i = 0; i < count; i++) await buttons.nth(i).click(CLICK);
  await page.locator('label', { hasText: 'Orbiting Flattener' }).locator('input').check(CLICK);
  await page.locator('label', { hasText: 'Hunting' }).locator('input').check(CLICK);
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});
