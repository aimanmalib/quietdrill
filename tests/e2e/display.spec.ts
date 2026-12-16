import { expect, test, type Page } from "@playwright/test";
import displayData from "../../data/display.json";
import { en, expectFloor, ms, watch } from "./helpers";

// The Display panel (PRD 5.10): text size, colors, movement, and Forget everything.
const PATHS = ["/", "/plan", "/teacher", "/about"];
const largest = Math.max(...displayData.sizes);
const button = (page: Page) => page.getByRole("button", { name: en.nav.display, exact: true });
const panel = (page: Page) => page.getByTestId("display-panel");
const pick = (page: Page, text: string, group: string) => panel(page).getByRole("group", { name: group }).getByText(text, { exact: true }).click();
const look = (page: Page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    return { size: root.style.fontSize, theme: root.dataset.theme, motion: root.dataset.motion, stored: Object.keys(localStorage) };
  });

test("a choice works at once, is there before the next page is drawn, and Forget everything clears it", async ({ page, context }) => {
  const log = watch(page);
  await page.goto("/");
  expect(await look(page)).toEqual({ size: "", theme: undefined, motion: undefined, stored: [] });
  await button(page).click();
  await pick(page, `${largest}%`, en.display.size.label);
  await pick(page, en.display.theme.dim, en.display.theme.label);
  await pick(page, en.display.motion.off, en.display.motion.label);
  const chosen = { size: `${largest}%`, theme: "dim", motion: "off", stored: [displayData.storageKey] };
  expect(await look(page)).toEqual(chosen);
  await expectFloor(page);

  // Without the page's own scripts only the small one in <head> runs: the theme is right from the first paint.
  await page.route("**/_next/**/*.js", (route) => route.fulfill({ body: "", contentType: "text/javascript" }));
  await page.goto("/about");
  expect(await look(page)).toEqual(chosen);
  await page.unroute("**/_next/**/*.js");

  await page.goto("/about");
  await page.getByRole("button", { name: "BM" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  expect(await look(page), "switching the language keeps the display").toEqual(chosen);
  await page.getByRole("button", { name: ms.nav.display, exact: true }).click();
  await expect(panel(page).getByRole("radio", { name: ms.display.theme.dim })).toBeChecked();
  await panel(page).getByRole("button", { name: ms.display.forget }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(panel(page).getByRole("status")).toHaveText(en.display.forgotten);
  expect(await look(page)).toEqual({ size: "", theme: undefined, motion: undefined, stored: [] });
  expect(await context.cookies()).toEqual([]);
  log.expectClean();
});

test("the panel works with the keyboard, and closes with Esc, a press outside, or focus moving on", async ({ page }) => {
  await page.goto("/about");
  await button(page).focus();
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeVisible();
  await panel(page).getByRole("radio", { name: `${displayData.sizes[0]}%` }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(panel(page).getByRole("radio", { name: `${displayData.sizes[1]}%` })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await expect(button(page)).toBeFocused();

  await page.keyboard.press("Enter");
  await page.getByTestId("practice-strip").click();
  await expect(panel(page)).toBeHidden();

  await button(page).click();
  await page.locator("main a").first().focus();
  await expect(panel(page)).toBeHidden();
});

test("a damaged saved setting is ignored", async ({ page }) => {
  const log = watch(page);
  for (const raw of ["{", "null", '{"size":900,"theme":"neon","motion":7}']) {
    await page.goto("/");
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [displayData.storageKey, raw]);
    await page.reload();
    expect(await look(page)).toMatchObject({ size: "", theme: undefined, motion: undefined });
  }
  log.expectClean();
});

test("the largest text fits a 320 px phone and a laptop on every page, panel open, in both languages", async ({ page }) => {
  const sizes = [{ width: 320, height: 568 }, page.viewportSize()!];
  await page.goto("/");
  await page.evaluate(([key, size]) => localStorage.setItem(key as string, JSON.stringify({ size })), [displayData.storageKey, largest]);
  for (const lang of [en, ms]) {
    if (lang === ms) {
      await page.getByRole("button", { name: "BM" }).click();
      // Over a real network the switch takes a moment; leaving before it ends makes the router reload the old page.
      await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    }
    for (const size of sizes) {
      await page.setViewportSize(size);
      for (const path of PATHS) {
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("lang", lang === ms ? "ms" : "en");
        await expectFloor(page);
        await page.getByRole("button", { name: lang.nav.display, exact: true }).click();
        await expect(panel(page)).toBeVisible();
        await expectFloor(page);
      }
    }
  }
});
