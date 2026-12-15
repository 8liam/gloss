import { expect, test, type ConsoleMessage, type Page } from '@playwright/test';

/** Frames rendered before pixels are checked. SwiftShader compiles shaders slowly. */
const MIN_FRAMES = 3;
const FRAME_TIMEOUT_MS = 45_000;
/** The high preset on swiftshader compiles many more shaders. */
const HIGH_FRAME_TIMEOUT_MS = 150_000;
const BACKEND_LOG = /\[gloss\] renderer backend: (webgpu|webgl2)/;
/** Minimum per-channel standard deviation that counts as "not blank". */
const MIN_PIXEL_STDDEV = 4;

test.use({
  launchOptions: { args: ['--in-process-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
});

interface RunResult {
  readonly errors: readonly string[];
  readonly backend: string | null;
  readonly stddev: number;
}

async function renderAndMeasure(page: Page, url: string, frameTimeout: number): Promise<RunResult> {
  const errors: string[] = [];
  let backend: string | null = null;
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') errors.push(msg.text());
    const match = BACKEND_LOG.exec(msg.text());
    if (match?.[1]) backend = match[1];
  });
  page.on('pageerror', (error: Error) => errors.push(error.message));

  await page.goto(url);
  await page.waitForFunction((min: number) => (window.__glossFrames ?? 0) >= min, MIN_FRAMES, {
    timeout: frameTimeout,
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
  return { errors, backend, stddev };
}

test('engine renders the dev sandbox without console errors', async ({ page }) => {
  const { errors, stddev } = await renderAndMeasure(page, '/showcase.html?preset=potato', FRAME_TIMEOUT_MS);
  expect(stddev).toBeGreaterThan(MIN_PIXEL_STDDEV);
  expect(errors).toEqual([]);
});

test('high preset renders on the forced WebGL2 backend', async ({ page }) => {
  test.setTimeout(HIGH_FRAME_TIMEOUT_MS + 30_000);
  const { errors, backend, stddev } = await renderAndMeasure(page, '/showcase.html?webgl&preset=high', HIGH_FRAME_TIMEOUT_MS);
  expect(backend).toBe('webgl2');
  expect(stddev).toBeGreaterThan(MIN_PIXEL_STDDEV);
  expect(errors).toEqual([]);
});
