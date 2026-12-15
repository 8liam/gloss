import { expect, test, type ConsoleMessage, type Page } from '@playwright/test';

/**
 * Real WebGPU backend. SwiftShader (engine.spec.ts) has no WebGPU adapter, so
 * this runs headed on macOS (Metal) and skips elsewhere.
 */
const HAS_GPU_HOST = process.platform === 'darwin' && !process.env['CI'];
const SKIP_REASON = 'needs a real WebGPU adapter: headed Chromium on macOS outside CI';
const URL = '/?preset=high&testhook';
const BACKEND_LOG = /\[gloss\] renderer backend: (webgpu|webgl2)/;
const GPU_ERROR = /GPUValidationError|Destroyed texture/;
/** Frames rendered after each step before pixels are checked. */
const SETTLE_FRAMES = 30;
const FRAME_TIMEOUT_MS = 60_000;
/** Minimum luminance standard deviation in the centre crop that counts as "not a flat colour". */
const MIN_CENTRE_STDDEV = 4;
const RESIZED_VIEWPORT = { width: 1000, height: 600 } as const;
/** Pixel stride when sampling the crop. */
const SAMPLE_STRIDE = 4;

test.use(
  HAS_GPU_HOST
    ? { headless: false, launchOptions: { args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan,WebGPU', '--use-angle=metal'] } }
    : {},
);

async function settle(page: Page): Promise<void> {
  const start = await page.evaluate(() => window.__glossFrames ?? 0);
  await page.waitForFunction((target: number) => (window.__glossFrames ?? 0) >= target, start + SETTLE_FRAMES, {
    timeout: FRAME_TIMEOUT_MS,
  });
}

/** Luminance standard deviation of the middle half of the canvas. */
async function centreStddev(page: Page): Promise<number> {
  const box = await page.locator('#gloss-canvas').boundingBox();
  if (!box) throw new Error('canvas has no layout box');
  const clip = { x: box.x + box.width / 4, y: box.y + box.height / 4, width: box.width / 2, height: box.height / 2 };
  const shot = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(
    async ({ base64, stride }: { base64: string; stride: number }) => {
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
      for (let i = 0; i < data.length; i += 4 * stride) {
        const v = ((data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0)) / 3;
        sum += v;
        sumSq += v * v;
        n += 1;
      }
      const mean = sum / n;
      // Clamp float error: a flat colour can give a tiny negative variance.
      return Math.sqrt(Math.max(0, sumSq / n - mean * mean));
    },
    { base64: shot, stride: SAMPLE_STRIDE },
  );
}

test('webgpu renders the scene through resize and a preset change', async ({ page }) => {
  test.skip(!HAS_GPU_HOST, SKIP_REASON);
  test.setTimeout(FRAME_TIMEOUT_MS * 4);
  const gpuErrors: string[] = [];
  let backend: string | null = null;
  page.on('console', (msg: ConsoleMessage) => {
    const text = msg.text();
    if (msg.type() === 'error' || GPU_ERROR.test(text)) gpuErrors.push(text);
    const match = BACKEND_LOG.exec(text);
    if (match?.[1]) backend = match[1];
  });
  page.on('pageerror', (error: Error) => gpuErrors.push(error.message));

  await page.goto(URL);
  await page.waitForFunction(() => (window.__glossFrames ?? 0) > 0, undefined, { timeout: FRAME_TIMEOUT_MS });
  test.skip(backend !== 'webgpu', `no WebGPU adapter (backend: ${backend ?? 'unknown'})`);

  await settle(page);
  expect(await centreStddev(page), 'after load').toBeGreaterThan(MIN_CENTRE_STDDEV);

  await page.setViewportSize(RESIZED_VIEWPORT);
  await settle(page);
  expect(await centreStddev(page), 'after resize').toBeGreaterThan(MIN_CENTRE_STDDEV);

  await page.evaluate(() => {
    const hook = window.__glossShowcase;
    if (!hook) throw new Error('window.__glossShowcase missing: load with ?testhook');
    hook.setPreset('medium');
  });
  await settle(page);
  expect(await centreStddev(page), 'after preset change').toBeGreaterThan(MIN_CENTRE_STDDEV);

  expect(gpuErrors).toEqual([]);
});
