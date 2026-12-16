import { expect, test, type Page } from "@playwright/test";
import { DRILL_STATES, en } from "./helpers";

// Forced colors (Windows contrast themes, PRD 5.10): the browser paints every background in the reader's page color.
// Every control must still show its edge, a chosen option must be in the reader's highlight color, focus must still show,
// every shape in the scene must be painted in the reader's own colors (D38), and the practice strip must still read. The
// last test takes our rules away and expects this check to notice. Chromium only: it is the engine that can
// emulate forced colors (playwright.config.ts keeps this file out of WebKit).
const PAGES = ["/", "/plan", "/teacher", "/about"];
const IN_DRILL = DRILL_STATES.filter(({ name }) => /^(waiting, countdown|running|paused)$/.test(name));

/** Controls without a visible edge, chosen options that look like the others, and scene shapes not in the reader's colors. */
const problems = (page: Page, at: string) =>
  page.evaluate((at) => {
    const out: string[] = [];
    const shown = (el: Element) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== "hidden" && !el.closest(".sr-only, [hidden]");
    };
    const page = getComputedStyle(document.body).backgroundColor;
    // What a system color is for this reader, as the browser resolves it.
    const system = (name: string) => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = `forced-color-adjust: none; color: ${name}`;
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    };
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
    document.querySelectorAll("[aria-pressed=true], label:has(> input:checked)").forEach((el) => {
      if (!shown(el)) return;
      const bg = getComputedStyle(el).backgroundColor;
      if (bg !== system("Highlight")) out.push(`${at}: chosen "${(el.textContent ?? "").trim().slice(0, 30)}" is painted ${bg}, not Highlight ${system("Highlight")}`);
    });
    document.querySelectorAll("[aria-pressed=false], label:has(> input[type=radio]:not(:checked))").forEach((el) => {
      if (shown(el) && getComputedStyle(el).backgroundColor === system("Highlight")) out.push(`${at}: "${(el.textContent ?? "").trim().slice(0, 30)}" is not chosen but looks chosen`);
    });
    const scene = document.querySelector("[data-testid=scene]");
    if (scene && shown(scene)) {
      const fill = (sel: string) => [...scene.querySelectorAll(sel)].filter(shown).map((el) => getComputedStyle(el).fill);
      const parts = [
        ["wall", ".fill-wall", "Canvas"], ["floor", ".fill-floor", "Canvas"], ["outside", ".fill-outside", "Canvas"],
        ["student", ".fill-primary", "Highlight"], ["teacher", ".fill-foreground", "CanvasText"],
        ["crowd", ".fill-crowd", "CanvasText"], ["alarm box", ".fill-alarm", "CanvasText"],
      ];
      for (const [name, sel, color] of parts) {
        const fills = fill(sel);
        if (name !== "crowd" && !fills.length) out.push(`${at}: no ${name} in the scene`);
        for (const f of new Set(fills)) if (f !== system(color)) out.push(`${at}: ${name} is painted ${f}, not ${color} ${system(color)}`);
      }
      for (const color of ["Highlight", "CanvasText"]) if (system(color) === system("Canvas")) out.push(`${at}: ${color} is the color of the page`);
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

async function openDisplay(page: Page) {
  await page.getByRole("button", { name: en.nav.display }).click();
  await expect(page.getByTestId("display-panel")).toBeVisible();
}

/** Deletes our forced-colors rules whose selector contains `selector`, and returns how many there were. */
const dropForcedRules = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    let dropped = 0;
    for (const sheet of document.styleSheets) {
      for (const media of sheet.cssRules) {
        if (!(media instanceof CSSMediaRule) || !media.conditionText.includes("forced-colors")) continue;
        for (let i = media.cssRules.length - 1; i >= 0; i--) {
          const rule = media.cssRules[i];
          if (!(rule instanceof CSSStyleRule) || !rule.selectorText.includes(selector)) continue;
          media.deleteRule(i);
          dropped++;
        }
      }
    }
    return dropped;
  }, selector);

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
    await page.goto("/");
    await openDisplay(page);
    found.push(...(await problems(page, "Display panel")));
    await shot("display");
    for (const state of IN_DRILL) {
      await state.go(page, en);
      found.push(...(await problems(page, state.name)));
      await shot(state.name.replace(/\W+/g, "-"));
    }
    expect(found).toEqual([]);
  });
}

test("the check notices when the scene or the chosen option loses the reader's colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await openDisplay(page);
  expect(await problems(page, "before")).toEqual([]);

  expect(await dropForcedRules(page, ":checked")).toBeGreaterThan(0);
  expect((await problems(page, "no highlight")).join("\n")).toMatch(/chosen .* not Highlight/);

  expect(await dropForcedRules(page, ":root")).toBeGreaterThan(0);
  const scene = (await problems(page, "no system colors")).join("\n");
  for (const part of ["wall", "floor", "student", "teacher", "alarm box"]) expect(scene).toContain(`${part} is painted`);
});
