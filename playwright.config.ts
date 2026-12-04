import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against the production build. Run `npm run build` first.
 * Uses the installed Microsoft Edge by default (no browser download needed);
 * set PW_CHANNEL=chrome or PW_CHANNEL= (empty, bundled Chromium) to change it.
 * Tests run one at a time because the demo account is shared in memory.
 */
const PORT = Number(process.env.E2E_PORT ?? 3210);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL ?? "msedge", viewport: { width: 1366, height: 900 } },
    },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
