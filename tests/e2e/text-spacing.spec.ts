import { expect, test, type Page } from "@playwright/test";
import { DRILL_STATES, en, expectFloor, ms, useLanguage } from "./helpers";

// WCAG 1.4.12 Text Spacing: a reader's own style sheet may set these four values, and nothing may be lost.
// https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html
const SPACING = `*, *::before, *::after { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
p { margin-bottom: 2em !important; }`;
const PAGES = ["/", "/plan", "/teacher", "/about"];
const IN_DRILL = DRILL_STATES.filter(({ name }) => /^(waiting|running|paused)/.test(name));
const SMALLEST = { width: 320, height: 568 };

/** Buttons whose text is cut off: wider or taller than the button, or scrolled inside it. */
const cutText = (page: Page, at: string) =>
  page.evaluate((at) =>
    [...document.querySelectorAll("button, [data-slot=button]")].flatMap((el) => {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height || el.closest(".sr-only, [hidden]") || getComputedStyle(el).visibility === "hidden") return [];
      // Only the words a reader sees: a name kept for screen readers (sr-only) is clipped on purpose.
      const clipped = (node: Element | null): boolean => {
        for (let e = node; e && e !== el.parentElement; e = e.parentElement) {
          const s = getComputedStyle(e);
          if (s.clip !== "auto" && s.clip !== "" || s.clipPath !== "none") return true;
        }
        return false;
      };
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const rects: DOMRect[] = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim() || clipped(node.parentElement)) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        rects.push(...range.getClientRects());
      }
      const inside = rects.every((t) => t.left >= box.left - 0.5 && t.right <= box.right + 0.5 && t.top >= box.top - 0.5 && t.bottom <= box.bottom + 0.5);
      const scrolled = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
      return inside && !scrolled ? [] : [`${at}: "${(el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(box.width)}x${Math.round(box.height)} cuts its text`];
    }), at);

const stopOnScreen = (page: Page) =>
  page.evaluate(() => {
    const stop = document.querySelector("[data-testid=drill-bar] button:last-of-type");
    if (!stop) return "no Stop";
    const b = stop.getBoundingClientRect();
    return b.left >= 0 && b.top >= 0 && b.right <= document.documentElement.clientWidth + 0.5 && b.bottom <= window.innerHeight + 0.5 ? "" : `Stop at ${Math.round(b.left)},${Math.round(b.top)} to ${Math.round(b.right)},${Math.round(b.bottom)}`;
  });

/** Sets the four values on every page this test opens, before the page draws. */
async function spaceText(page: Page, lang: "en" | "ms", baseURL: string) {
  await useLanguage(page, lang, baseURL);
  await page.setViewportSize(SMALLEST);
  await page.addInitScript((css) => {
    const add = () => document.head.append(Object.assign(document.createElement("style"), { textContent: css, id: "text-spacing" }));
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add);
    else add();
  }, SPACING);
}

for (const [lang, m] of [["en", en], ["ms", ms]] as const) {
  test(`WCAG 1.4.12 text spacing at 320 px, four pages: no sideways scroll, no cut button text (${lang})`, async ({ page, baseURL }) => {
    await spaceText(page, lang, baseURL!);
    const found: string[] = [];
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator("#text-spacing")).toBeAttached();
      await expectFloor(page);
      found.push(...(await cutText(page, path)));
    }
    expect(found).toEqual([]);
  });

  for (const state of IN_DRILL) {
    test(`WCAG 1.4.12 text spacing at 320 px, ${state.name}: no sideways scroll, no cut button text, Stop on the screen (${lang})`, async ({ page, baseURL }) => {
      await spaceText(page, lang, baseURL!);
      await state.go(page, m);
      await expect(page.locator("#text-spacing")).toBeAttached();
      await expect(page.getByTestId("drill-bar").getByRole("button", { name: m.drill.stop, exact: true })).toBeVisible();
      await expectFloor(page);
      const found = await cutText(page, state.name);
      const stop = await stopOnScreen(page);
      expect([...found, ...(stop ? [`${state.name}: ${stop}`] : [])]).toEqual([]);
    });
  }
}
