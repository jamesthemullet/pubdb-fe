import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "node e2e/fixtures/mock-api-server.js",
      url: "http://localhost:4010/api/v1/contributors/leaderboard",
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      // NOTE: with reuseExistingServer (default outside CI), a dev server
      // already running on :3000 from before this config change won't have
      // API_URL set — restart it so SSR-fetching pages pick up the mock API.
      command: "yarn dev",
      url: "http://localhost:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { API_URL: "http://localhost:4010" },
    },
  ],
});
