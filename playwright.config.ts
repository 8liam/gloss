import { defineConfig } from '@playwright/test';

const CI = Boolean(process.env['CI']);

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  // SwiftShader on a shared CI runner is slow and occasionally drops a frame window; one retry, with a trace.
  retries: CI ? 1 : 0,
  reporter: CI ? [['line'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:4173', viewport: { width: 1280, height: 720 }, trace: 'on-first-retry' },
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !CI,
  },
});
