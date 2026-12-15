import { defineConfig } from 'vitest/config';

/** Headless physics sweeps (gate probes, playthroughs) run real 64 Hz sims; the 5 s default flakes on CI runners. */
const SIM_TEST_TIMEOUT_MS = 60_000;

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
    passWithNoTests: true,
    testTimeout: SIM_TEST_TIMEOUT_MS,
  },
});
