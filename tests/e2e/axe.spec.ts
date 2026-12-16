import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DRILL_STATES, en, ms, record, useLanguage } from "./helpers";

// H4: axe-core, WCAG 2.2 level A and AA, on every page and every state of the drill, in both themes and both languages.
// Violations fail. "Needs review" are places axe cannot decide by itself; they are counted, so the number is not hidden.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const setup = Buffer.from(JSON.stringify({ v: 1, m: "The big oak", l: "Ms. Rivera", n: "Bring your coat" })).toString("base64url");

const OTHER_STATES = [
  { name: "ready, school link", go: async (page: Page) => { await page.goto(`/#s=${setup}`); await expect(page.getByTestId("link-note")).toBeVisible(); } },
  { name: "ready, broken link", go: async (page: Page) => { await page.goto("/#s=bm90LWpzb24"); await expect(page.getByTestId("link-broken")).toBeVisible(); } },
  { name: "/plan", go: async (page: Page) => void (await page.goto("/plan")) },
  {
    name: "/plan, filled in",
    go: async (page: Page) => {
      await page.goto("/plan");
      await page.getByTestId("plan-name").fill("Sam");
      for (const box of await page.getByTestId("plan-form").locator("input[type=checkbox]").all()) await box.check();
      await page.getByTestId("plan-form").locator("input[type=radio]").first().check();
    },
  },
  { name: "/teacher", go: async (page: Page, m: typeof en) => { await page.goto("/teacher"); await expect(page.getByRole("button", { name: m.teacher.copy, exact: true })).toBeEnabled(); } },
  { name: "/teacher, with a link", go: async (page: Page) => { await page.goto("/teacher"); await page.getByTestId("setup-meet-at").fill("The big oak"); await expect(page.getByTestId("qr")).toBeVisible(); } },
  { name: "/about", go: async (page: Page) => void (await page.goto("/about")) },
  {
    name: "/about, Display open",
    go: async (page: Page, m: typeof en) => {
      await page.goto("/about");
      await page.getByRole("button", { name: m.nav.display, exact: true }).click();
      await expect(page.getByTestId("display-panel")).toBeVisible();
    },
  },
  {
    name: "page not found",
    go: async (page: Page, m: typeof en) => {
      // With the files already in its cache, WebKit fetches everything for a 404 and still never reports "load". So this
      // waits for what axe looks at: the text, the styles and the font.
      await page.goto("/no-such-page", { waitUntil: "commit" });
      await expect(page.getByRole("heading", { name: m.notFound.title })).toBeVisible();
      await expect.poll(() => page.evaluate(() => `${document.readyState !== "loading"} ${document.styleSheets.length > 0} ${document.fonts.status}`)).toBe("true true loaded");
    },
  },
];

const RUNS = (["light", "dim"] as const).flatMap((theme) => ([["en", en], ["ms", ms]] as const).map(([lang, m]) => ({ theme, lang, m })));
for (const { theme, lang, m } of RUNS) {
  for (const [part, states] of [["the drill", DRILL_STATES], ["links and pages", OTHER_STATES]] as const) {
    test(`H4: axe finds nothing wrong in ${states.length} states of ${part}, ${theme}, ${lang}`, async ({ page, browserName, baseURL }) => {
      await page.emulateMedia({ colorScheme: theme === "dim" ? "dark" : "light", reducedMotion: "reduce" });
      await useLanguage(page, lang, baseURL!);
      const violations: string[] = [];
      const review: Record<string, number> = {};
      let rules = 0;
      for (const state of states) {
        // A clean start: going to the same page with only a new #s= part would not load it again.
        await page.goto("about:blank");
        await state.go(page, m);
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        // A button that is still fading from disabled to enabled has no final color yet.
        await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
        const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        for (const v of result.violations) violations.push(`${state.name}: ${v.id} on ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
        for (const r of result.incomplete) review[r.id] = (review[r.id] ?? 0) + r.nodes.length;
        rules = Math.max(rules, result.passes.length);
      }
      record("H4", { browser: browserName, theme, lang, part, states: states.length, violations: violations.length, needsReview: review });
      expect(rules, "axe really ran").toBeGreaterThan(10);
      expect(violations).toEqual([]);
    });
  }
}

test("the check notices a page that is wrong", async ({ page }) => {
  await page.goto("/about");
  await page.evaluate(() => document.querySelector("html")!.removeAttribute("lang"));
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(result.violations.map((v) => v.id)).toContain("html-has-lang");
});
