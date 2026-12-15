import { expect, test, type ConsoleMessage } from '@playwright/test';

/** Frames rendered before pixels are checked. SwiftShader compiles shaders slowly. */
const MIN_FRAMES = 3;
const FRAME_TIMEOUT_MS = 45_000;
/** Minimum per-channel standard deviation that counts as "not blank". */
const MIN_PIXEL_STDDEV = 4;

test.use({
  launchOptions: { args: ['--in-process-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
});

test('engine renders the dev sandbox without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (error: Error) => errors.push(error.message));

  await page.goto('/?preset=potato');
  await page.waitForFunction((min: number) => (window.__glossFrames ?? 0) >= min, MIN_FRAMES, {
    timeout: FRAME_TIMEOUT_MS,
  });

  const shot = (await page.locator('#gloss-canvas').screenshot()).toString('base64');
  const stddev = await page.evaluate(async (base64: string) => {
    const img = new Image();
    img.src = `data:image/png;base64,${base64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    if (!ctx) return 0;
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    let sum = 0;
    let sumSq = 0;
    let n = 0;
    for (let i = 0; i < data.length; i += 16) {
      const v = (data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0);
      sum += v / 3;
      sumSq += (v / 3) ** 2;
      n += 1;
    }
    const mean = sum / n;
    return Math.sqrt(sumSq / n - mean * mean);
  }, shot);

  expect(stddev).toBeGreaterThan(MIN_PIXEL_STDDEV);
  expect(errors).toEqual([]);
});
