import { defineConfig } from "@playwright/test";

const PORT = 3200;

export default defineConfig({
  testDir: "./test/e2e",
  // Generous: this single test covers the full demo script across two
  // browser contexts, with first-visit Turbopack route compilation on
  // several pages along the way.
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `rm -rf data/e2e && HISAARA_DATA_DIR=./data/e2e node_modules/.bin/next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/onboarding`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
