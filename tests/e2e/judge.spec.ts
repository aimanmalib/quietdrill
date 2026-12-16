import { expect, test } from "@playwright/test";
import { en, phase, record, watch } from "./helpers";

// H1: from opening the address to the first step of the drill. Also runs on the live site with E2E_BASE.
const CLICKS_MAX = 2;
const SECONDS_MAX = 10;

test("H1: the first step is at most two clicks and ten seconds away, with no account", async ({ page, browserName }) => {
  const log = watch(page);
  let clicks = 0;
  const began = Date.now();
  await page.goto("/");
  await expect(page.locator("input[type=password], input[type=email]")).toHaveCount(0);
  while ((await phase(page).getAttribute("data-phase")) !== "running" && clicks < CLICKS_MAX) {
    await page.getByRole("button", { name: en.home.start }).click();
    clicks++;
    await expect(phase(page)).not.toHaveAttribute("data-phase", "ready");
  }
  await expect(page.getByRole("heading", { name: en.drill.steps.alarm.title })).toBeFocused();
  const seconds = (Date.now() - began) / 1000;
  expect(clicks).toBeLessThanOrEqual(CLICKS_MAX);
  expect(seconds).toBeLessThanOrEqual(SECONDS_MAX);
  record("H1", { browser: browserName, live: Boolean(process.env.E2E_BASE), clicks, seconds: +seconds.toFixed(1) });
  log.expectClean();
});
