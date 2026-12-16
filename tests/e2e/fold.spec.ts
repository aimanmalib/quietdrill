import { expect, test, type Page } from "@playwright/test";
import { en, ms } from "./helpers";

// The first screen without scrolling (DESIGN.md "Fold"), measured in both browsers and both languages.
// "Visible" means inside the window and not under the sticky Start bar.
type Check = { size: { width: number; height: number }; see: string[]; enOnly?: string[] };
const CHECKS: Check[] = [
  { size: { width: 1440, height: 900 }, see: ["h1", "lead", "scene", "dial-sound", "dial-surprise", "dial-crowd", "start"] },
  { size: { width: 1440, height: 789 }, see: ["h1", "lead", "scene", "dial-sound", "dial-surprise", "dial-crowd", "start"] },
  { size: { width: 1366, height: 657 }, see: ["h1", "lead", "scene", "dial-sound", "dial-surprise", "dial-crowd", "start"] },
  { size: { width: 390, height: 664 }, see: ["h1", "lead", "scene", "dial-sound-track", "start"], enOnly: ["dial-surprise-label"] },
  { size: { width: 375, height: 553 }, see: ["h1", "lead", "scene", "dial-sound-label", "start"] },
];

const SELECT: Record<string, string> = {
  h1: "h1",
  lead: "h1 + p",
  scene: "[data-testid=scene]",
  "dial-sound": "[data-testid=dial-sound]",
  "dial-surprise": "[data-testid=dial-surprise]",
  "dial-crowd": "[data-testid=dial-crowd]",
  "dial-sound-track": "[data-testid=dial-sound] input[type=range]",
  "dial-sound-label": "[data-testid=dial-sound] > div:first-child",
  "dial-surprise-label": "[data-testid=dial-surprise] > div:first-child",
  start: "[data-testid=start-bar] button",
};

async function hidden(page: Page, names: string[]) {
  return page.evaluate(
    ({ names, select }) => {
      const bar = document.querySelector("[data-testid=start-bar]")!.getBoundingClientRect();
      return names
        .map((name) => {
          const el = document.querySelector(select[name]);
          if (!el) return `${name}: missing`;
          const box = el.getBoundingClientRect();
          const limit = name === "start" ? window.innerHeight : bar.top;
          return box.top >= 0 && box.bottom <= limit + 0.5 ? null : `${name}: bottom ${Math.round(box.bottom)} > ${Math.round(limit)}`;
        })
        .filter(Boolean);
    },
    { names, select: SELECT },
  );
}

for (const { size, see, enOnly = [] } of CHECKS) {
  test(`first screen at ${size.width}x${size.height}: ${see.join(", ")}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/");
    await expect(page.locator("[data-ready]")).toBeAttached();
    expect(await hidden(page, [...see, ...enOnly]), "EN").toEqual([]);

    await page.getByRole("button", { name: "BM" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.home.title);
    expect(await hidden(page, see), "BM").toEqual([]);
    expect(en.home.title).not.toEqual(ms.home.title);
  });
}
