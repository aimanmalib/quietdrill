import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

const read = (file: string) => JSON.parse(readFileSync(join(__dirname, "..", "..", file), "utf8"));
export const en = read("messages/en.json");
export const ms = read("messages/ms.json");
export const config = read("kit.config.json");

/** Fill `{name}`-style placeholders the way lib/i18n.ts does. */
export const fill = (text: string, vars: Record<string, string | number> = {}) => {
  const all: Record<string, string | number> = { name: config.name, event: config.event, ...vars };
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => String(all[key] ?? whole));
};

/** Collects console errors, page errors and failed requests; call `expectClean()` at the end of a test. */
export function watch(page: Page) {
  const problems: string[] = [];
  // A route prefetch (?_rsc=) cut short by navigation: Chromium reports a failed request, WebKit a page error.
  // The kit's own links do not prefetch; this keeps the watcher honest if an entry adds one that does.
  const prefetchCut = (text: string) => text.includes("_rsc=") && /cancel|abort|access control checks/i.test(text);
  page.on("console", (m) => m.type() === "error" && !prefetchCut(m.text()) && problems.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => !prefetchCut(e.message) && problems.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) => {
    const why = r.failure()?.errorText ?? "";
    if (prefetchCut(`${r.url()} ${why}`)) return;
    problems.push(`requestfailed: ${r.url()} ${why}`);
  });
  page.on("response", (r) => r.status() >= 400 && problems.push(`http ${r.status()}: ${r.url()}`));
  return { expectClean: () => expect(problems).toEqual([]) };
}

export const TOUCH_MIN = 44; // CSS px, WCAG 2.5.5

/** Visual floor for one rendered page: nothing wider than the viewport, nothing tappable smaller than 44 px. */
export async function expectFloor(page: Page) {
  const result = await page.evaluate((min) => {
    const root = document.documentElement;
    const small: string[] = [];
    document.querySelectorAll("a, button, input:not([type=hidden]), select, textarea, summary, label:has(input)").forEach((el) => {
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (!box.width || !box.height || style.visibility === "hidden") return;
      if (el.closest(".sr-only") || el.closest("[aria-hidden=true]")) return;
      if (el.matches("input[type=radio], input[type=checkbox]")) return; // measured through their label
      if (el.matches("a") && style.display.startsWith("inline") && el.closest("p, li, dd")) return; // links inside a sentence
      if (box.height < min - 0.5 || box.width < min - 0.5) {
        small.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(box.width)}x${Math.round(box.height)}`);
      }
    });
    // Name what sticks out, so a failure says which element to fix instead of only how many pixels.
    const wide = [...document.querySelectorAll("body *")]
      .map((el) => ({ el, right: el.getBoundingClientRect().right }))
      .filter((x) => x.right > root.clientWidth + 0.5)
      .sort((a, b) => b.right - a.right)
      .slice(0, 6)
      .map((x) => `${x.el.tagName.toLowerCase()}.${String(x.el.className).split(" ").slice(0, 4).join(".")} right=${Math.round(x.right)} "${(x.el.textContent ?? "").trim().slice(0, 24)}"`);
    const overflow = root.scrollWidth - root.clientWidth;
    return { overflow, wide: overflow > 0 ? wide : [], small };
  }, TOUCH_MIN);
  expect(result.wide, `horizontal overflow of ${result.overflow}px`).toEqual([]);
  expect(result.overflow, "horizontal overflow in px").toBeLessThanOrEqual(0);
  expect(result.small, "touch targets under 44 px").toEqual([]);
}

/** One measured result, printed as `H4 {…}`. scripts/evidence.mjs reads these lines and writes docs/EVIDENCE.md from them. */
/** Buttons whose text is cut off: wider or taller than the button, or scrolled inside it. */
export const cutText = (page: Page, at: string) =>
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

export const record = (id: string, result: object) => console.log(`${id} ${JSON.stringify(result)}`);

export const phase = (page: Page) => page.locator("section[data-phase]");
export const dialUp = (page: Page, id: string, m = en) => page.getByTestId(`dial-${id}`).getByRole("button", { name: fill(m.dials.up, { dial: m.dials[id].label }) });

/** What the page sees when the visitor switches to another tab, or comes back. */
export const setVisibility = (page: Page, state: "hidden" | "visible") =>
  page.evaluate((value) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);

/** The start screen, ready for input, with these dial levels set by pressing the buttons. */
export async function openDrill(page: Page, levels: Record<string, number> = {}, m = en) {
  await page.goto("/");
  await expect(page.locator("[data-ready]")).toBeAttached();
  for (const [id, level] of Object.entries(levels)) for (let i = 0; i < level; i++) await dialUp(page, id, m).click();
}

/** Every state the drill can show, reached the way a student reaches it. Used by the accessibility and layout checks. */
export const DRILL_STATES: { name: string; go: (page: Page, m: typeof en) => Promise<void> }[] = [
  { name: "ready", go: (page, m) => openDrill(page, {}, m) },
  { name: "ready, dials up", go: (page, m) => openDrill(page, { sound: 4, surprise: 4, crowd: 4 }, m) },
  { name: "check", go: async (page, m) => { await openDrill(page, { sound: 1 }, m); await start(page, m, "check"); } },
  { name: "waiting, countdown", go: async (page, m) => { await openDrill(page, { surprise: 1 }, m); await start(page, m, "waiting"); } },
  { name: "waiting, time bar", go: async (page, m) => { await openDrill(page, { surprise: 2 }, m); await start(page, m, "waiting"); } },
  { name: "waiting, no clock", go: async (page, m) => { await openDrill(page, { surprise: 4 }, m); await start(page, m, "waiting"); } },
  { name: "running", go: async (page, m) => { await openDrill(page, { crowd: 2 }, m); await start(page, m, "running"); } },
  {
    name: "running, with sound",
    go: async (page, m) => {
      await openDrill(page, { sound: 1, crowd: 4 }, m);
      await start(page, m, "check");
      await page.getByRole("button", { name: m.check.done }).click();
      await page.getByRole("button", { name: m.drill.next, exact: true }).click();
      await expect(page.getByTestId("drill-step")).toHaveAttribute("data-step", "2");
    },
  },
  {
    name: "paused",
    go: async (page, m) => {
      await openDrill(page, {}, m);
      await start(page, m, "running");
      await setVisibility(page, "hidden");
      await setVisibility(page, "visible");
      await expect(phase(page)).toHaveAttribute("data-phase", "paused");
    },
  },
  {
    name: "stopped",
    go: async (page, m) => {
      await openDrill(page, {}, m);
      await start(page, m, "running");
      await page.keyboard.press("Escape");
      await expect(phase(page)).toHaveAttribute("data-phase", "stopped");
    },
  },
  {
    name: "after",
    go: async (page, m) => {
      await openDrill(page, { crowd: 1 }, m);
      await start(page, m, "running");
      for (let step = 1; step < 8; step++) await page.getByRole("button", { name: m.drill.next, exact: true }).click();
      await page.getByRole("button", { name: m.drill.finish }).click();
      await page.getByRole("button", { name: m.drill.after.feel.bit }).click();
      await expect(page.getByTestId("feel-reply")).toBeVisible();
    },
  },
];

async function start(page: Page, m: typeof en, expected: string) {
  await page.getByRole("button", { name: m.home.start }).click();
  await expect(phase(page)).toHaveAttribute("data-phase", expected);
}

/** Opens the site in one language from the first request on, the way a returning visitor has it. */
export const useLanguage = (page: Page, lang: "en" | "ms", base: string) => page.context().addCookies([{ name: "lang", value: lang, url: base }]);
