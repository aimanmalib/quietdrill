import { expect, test, type Page } from "@playwright/test";
import displayData from "../../data/display.json";
import tokens from "../../design/tokens.json";
import { cutText, en, expectFloor, ms, watch } from "./helpers";

// The Display panel (PRD 5.10): text size, colors, movement, contrast, and Forget everything.
const PATHS = ["/", "/plan", "/teacher", "/about"];
const largest = Math.max(...displayData.sizes);
const button = (page: Page) => page.getByRole("button", { name: en.nav.display, exact: true });
const panel = (page: Page) => page.getByTestId("display-panel");
const pick = (page: Page, text: string, group: string) => panel(page).getByRole("group", { name: group }).getByText(text, { exact: true }).click();
const look = (page: Page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    return { size: root.style.fontSize, theme: root.dataset.theme, motion: root.dataset.motion, contrast: root.dataset.contrast, stored: Object.keys(localStorage) };
  });

test("a choice works at once, is there before the next page is drawn, and Forget everything clears it", async ({ page, context }) => {
  const log = watch(page);
  await page.goto("/");
  expect(await look(page)).toEqual({ size: "", theme: undefined, motion: undefined, contrast: undefined, stored: [] });
  await button(page).click();
  await pick(page, `${largest}%`, en.display.size.label);
  await pick(page, en.display.theme.dim, en.display.theme.label);
  await pick(page, en.display.motion.off, en.display.motion.label);
  await pick(page, en.display.contrast.more, en.display.contrast.label);
  const chosen = { size: `${largest}%`, theme: "dim", motion: "off", contrast: "more", stored: [displayData.storageKey] };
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
  expect(await look(page)).toEqual({ size: "", theme: undefined, motion: undefined, contrast: undefined, stored: [] });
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
  for (const raw of ["{", "null", '{"size":900,"theme":"neon","motion":7,"contrast":"max"}']) {
    await page.goto("/");
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [displayData.storageKey, raw]);
    await page.reload();
    expect(await look(page)).toMatchObject({ size: "", theme: undefined, motion: undefined, contrast: undefined });
  }
  log.expectClean();
});

test("the largest text fits a 320 px phone and a laptop on every page, panel open, in both languages (BM with Wide letter spacing), and no button cuts its words", async ({ page }) => {
  const sizes = [{ width: 320, height: 568 }, page.viewportSize()!];
  await page.goto("/");
  await page.evaluate(([key, size]) => localStorage.setItem(key as string, JSON.stringify({ size })), [displayData.storageKey, largest]);
  const cut: string[] = [];
  for (const lang of [en, ms]) {
    if (lang === ms) {
      // The second pass adds Wide letter spacing, which makes every word longer still.
      await page.evaluate(([key, size]) => localStorage.setItem(key as string, JSON.stringify({ size, spacing: "wide" })), [displayData.storageKey, largest]);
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
        cut.push(...(await cutText(page, `${path} ${size.width} px ${lang === ms ? "ms, wide" : "en"}`)));
      }
    }
  }
  expect(cut).toEqual([]);
});

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

test("More contrast: the panel and the device's own setting both give the darker text and lines, in Light and Dim", async ({ page }) => {
  const body = page.locator("body");
  for (const [theme, scheme] of [["light", "light"], ["dim", "dark"]] as const) {
    const more = { ...tokens.color[theme], ...tokens.color.more[theme] };
    await page.emulateMedia({ colorScheme: scheme, contrast: "no-preference" });
    await page.goto("/plan");
    await expect(body).toHaveCSS("color", rgb(tokens.color[theme].text));
    await button(page).click();
    await pick(page, en.display.contrast.more, en.display.contrast.label);
    await expect(body).toHaveCSS("color", rgb(more.text));
    await expect(page.locator("main input[type=text]").first()).toHaveCSS("border-top-color", rgb(more.control));
    await pick(page, en.display.contrast.system, en.display.contrast.label);
    await expect(body).toHaveCSS("color", rgb(tokens.color[theme].text));
    await page.emulateMedia({ colorScheme: scheme, contrast: "more" });
    await expect(body).toHaveCSS("color", rgb(more.text));
  }
});

test("Letter spacing Wide: wider letters and words on every page, nothing wider than a 320 px phone, and Normal brings it back", async ({ page }) => {
  const log = watch(page);
  const spacing = () => page.locator("main p").first().evaluate((el) => { const s = getComputedStyle(el); return [s.letterSpacing, s.wordSpacing]; });
  await page.goto("/");
  const normal = await spacing();
  await button(page).click();
  await pick(page, en.display.spacing.wide, en.display.spacing.label);
  await expect(page.locator("html")).toHaveAttribute("data-spacing", "wide");
  const fontSize = await page.locator("main p").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const px = (em: number) => `${Math.round(em * fontSize * 100) / 100}px`;
  expect(await spacing()).not.toEqual(normal);
  expect((await spacing()).map((v) => `${Math.round(parseFloat(v) * 100) / 100}px`)).toEqual([px(0.12), px(0.16)]);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 320, height: 568 });
  for (const lang of [en, ms]) {
    if (lang === ms) {
      await page.getByRole("button", { name: "BM" }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    }
    for (const path of PATHS) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-spacing", "wide");
      await expectFloor(page);
    }
  }
  await page.getByRole("button", { name: ms.nav.display, exact: true }).click();
  await pick(page, ms.display.spacing.normal, ms.display.spacing.label);
  await expect(page.locator("html")).not.toHaveAttribute("data-spacing", /.*/);
  log.expectClean();
});
