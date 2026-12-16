import { expect, test, type Page } from "@playwright/test";
import { DRILL_STATES, en } from "./helpers";

// Forced colors (Windows contrast themes, PRD 5.10): the browser paints every background in the reader's page color.
// Every control must still show its edge, focus must still show, the people and the alarm box in the scene must still
// stand out from the wall and floor, and the practice strip must still read. Chromium only: it is the engine that can
// emulate forced colors (playwright.config.ts keeps this file out of WebKit).
const PAGES = ["/", "/plan", "/teacher", "/about"];
const IN_DRILL = DRILL_STATES.filter(({ name }) => /^(waiting, countdown|running|paused)$/.test(name));

/** Controls without a visible edge, and scene shapes painted in the same color as the ground behind them. */
const problems = (page: Page, at: string) =>
  page.evaluate((at) => {
    const out: string[] = [];
    const shown = (el: Element) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== "hidden" && !el.closest(".sr-only, [hidden]");
    };
    const page = getComputedStyle(document.body).backgroundColor;
    const controls = "button, [data-slot=button], label:has(> input[type=radio]), input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=hidden]), textarea, select";
    document.querySelectorAll(controls).forEach((el) => {
      if (!shown(el)) return;
      const s = getComputedStyle(el);
      const edge = ["Top", "Right", "Bottom", "Left"].every((side) => {
        const st = s.getPropertyValue(`border-${side.toLowerCase()}-style`);
        const w = parseFloat(s.getPropertyValue(`border-${side.toLowerCase()}-width`));
        const c = s.getPropertyValue(`border-${side.toLowerCase()}-color`);
        return st !== "none" && st !== "hidden" && w >= 1 && c !== page && !/^rgba\(.*,\s*0\)$/.test(c) && c !== "transparent";
      });
      if (s.color === s.backgroundColor) out.push(`${at}: ${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}" has text in its own background color`);
      if (!edge) out.push(`${at}: ${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}" has no visible edge`);
    });
    const scene = document.querySelector("[data-testid=scene]");
    if (scene && shown(scene)) {
      const fill = (sel: string) => [...scene.querySelectorAll(sel)].filter(shown).map((el) => getComputedStyle(el).fill);
      const grounds = new Set([...fill(".fill-wall"), ...fill(".fill-floor")]);
      for (const [name, sel] of [["student", ".fill-primary"], ["teacher", ".fill-foreground"], ["crowd", ".fill-crowd"], ["alarm box", ".fill-alarm"]]) {
        const fills = fill(sel);
        if (name !== "crowd" && !fills.length) out.push(`${at}: no ${name} in the scene`);
        for (const f of fills) if (grounds.has(f)) out.push(`${at}: ${name} is painted ${f}, the color of the wall or floor`);
      }
    }
    const strip = document.querySelector("[data-testid=practice-strip]");
    if (strip && shown(strip)) {
      const s = getComputedStyle(strip);
      const behind = getComputedStyle(strip.parentElement!).backgroundColor;
      if (s.color === behind || s.color === s.backgroundColor) out.push(`${at}: the practice strip text is the color of its ground`);
    }
    return out;
  }, at);

/** Tabs through the first controls and returns the ones whose focus ring cannot be seen. */
async function focusProblems(page: Page, at: string, presses = 14) {
  const out: string[] = [];
  await page.locator("body").click({ position: { x: 1, y: 1 } });
  for (let i = 0; i < presses; i++) {
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      // Inside a native date field, focus can sit on the browser's own calendar button, which the browser draws itself.
      if (el.matches("input[type=date]:not(:focus-visible)")) return null;
      const s = getComputedStyle(el);
      const bg = getComputedStyle(document.body).backgroundColor;
      return { name: `${el.tagName.toLowerCase()} "${(el.textContent ?? el.getAttribute("aria-label") ?? "").trim().slice(0, 30)}"`, ok: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2 && s.outlineColor !== bg };
    });
    if (ring && !ring.ok) out.push(`${at}: focus on ${ring.name} cannot be seen`);
  }
  return out;
}

for (const scheme of ["light", "dark"] as const) {
  test(`forced colors (${scheme} system colors): controls, focus, the scene and the strip stay visible`, async ({ page }, info) => {
    await page.emulateMedia({ forcedColors: "active", colorScheme: scheme });
    await page.setViewportSize({ width: 390, height: 844 });
    const found: string[] = [];
    const shot = async (name: string) => page.screenshot({ path: info.outputPath(`forced-${scheme}-${name}.png`) });
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator("main")).toBeVisible();
      found.push(...(await problems(page, path)), ...(await focusProblems(page, path)));
      await shot(path === "/" ? "home" : path.slice(1));
    }
    for (const state of IN_DRILL) {
      await state.go(page, en);
      found.push(...(await problems(page, state.name)));
      await shot(state.name.replace(/\W+/g, "-"));
    }
    expect(found).toEqual([]);
  });
}
