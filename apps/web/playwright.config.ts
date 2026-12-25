import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  timeout: 30_000,
  fullyParallel: true,
  retries: 0,
  expect: {
    toHaveScreenshot: {
      threshold: 0,
      maxDiffPixels: 32,
      animations: "disabled",
      caret: "hide",
      scale: "css",
    },
  },
  use: {
    baseURL: "http://localhost:4173",
    colorScheme: "light",
    viewport: { width: 1280, height: 900 },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node ../../node_modules/serve/build/main.js out -p 4173 --no-port-switching",
    url: "http://localhost:4173/components",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
