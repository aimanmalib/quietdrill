import { defineConfig, devices } from "@playwright/test";

// The two views a judge uses: a phone (WebKit, iPhone 13) and a laptop (Chromium, 1440 wide).
// Tests run against the production build: `npm run build && npm run e2e`.
const PORT = Number(process.env.E2E_PORT ?? 4317);
// E2E_BASE points a run at a site that is already up, for example the live one.
const LIVE = process.env.E2E_BASE;
const BASE = LIVE ?? `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: BASE, trace: "retain-on-failure" },
  projects: [
    // page.pdf() (H9) and recording every frame (H6) exist in Chromium only: those two files run there.
    { name: "webkit-iphone13", use: { ...devices["iPhone 13"] }, testIgnore: ["**/print.spec.ts", "**/flash.spec.ts"] },
    { name: "chromium-1440", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: LIVE ? undefined : {
    command: `npm run start -- -p ${PORT} -H 127.0.0.1`,
    url: BASE,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
