import { expect, test, type Page } from "@playwright/test";
import { cutText, DRILL_STATES, en, expectFloor, ms, record, TOUCH_MIN, useLanguage } from "./helpers";

// H10: the drill on small screens, in large text and zoomed in. tests/e2e/floor.spec.ts and display.spec.ts cover the
// other pages the same way.
const BAR_MIN = 56;
const SIZES = [{ width: 320, height: 568 }, { width: 375, height: 553 }, { width: 750, height: 342 }];
const PAGES = ["/", "/plan", "/teacher", "/about"];
const IN_DRILL = DRILL_STATES.filter(({ name }) => /^(waiting|running|paused)/.test(name));

/** The bar buttons that are smaller than 56 px, not wholly inside the window, or too narrow for their own word. */
const barProblems = (page: Page, names: string[], at: string) =>
  page.evaluate(
    ([min, names, at]) =>
      [...document.querySelectorAll("[data-testid=drill-bar] button")].flatMap((el) => {
        const box = el.getBoundingClientRect();
        const name = (el.textContent ?? "").trim();
        const label = `${at}: ${name} ${Math.round(box.width)}x${Math.round(box.height)}`;
        if (!(names as string[]).includes(name)) return [`${label} is not a known button`];
        const inside = box.left >= 0 && box.top >= 0 && box.right <= document.documentElement.clientWidth + 0.5 && box.bottom <= window.innerHeight + 0.5;
        const word = document.createRange();
        word.selectNodeContents(el);
        const text = word.getBoundingClientRect();
        const fits = text.left >= box.left && text.right <= box.right;
        return [...(fits ? [] : [`${label} is narrower than its word`]), ...(inside ? [] : [`${label} sticks out`]), ...(Math.min(box.height, box.width) < (min as number) - 0.5 ? [`${label} is too small`] : [])];
      }),
    [BAR_MIN, names, at] as const,
  );

for (const [lang, m] of [["en", en], ["ms", ms]] as const) {
  test(`H10: Stop and Next stay on the screen, at least ${BAR_MIN} px, at 100% and 150% text (${lang})`, async ({ page, browserName, baseURL }) => {
    await useLanguage(page, lang, baseURL!);
    const problems: string[] = [];
    const cut: string[] = [];
    let measured = 0;
    for (const state of IN_DRILL) {
      await page.setViewportSize(SIZES[0]);
      await state.go(page, m);
      for (const text of ["100%", "150%"]) {
        await page.evaluate((size) => void (document.documentElement.style.fontSize = size), text);
        for (const size of SIZES) {
          await page.setViewportSize(size);
          await expect(page.getByTestId("drill-bar").getByRole("button", { name: m.drill.stop, exact: true })).toBeVisible();
          problems.push(...(await barProblems(page, [m.drill.stop, m.drill.next], `${state.name} ${size.width}x${size.height} ${text}`)));
          await expectFloor(page);
          // Every button on the card holds its words too, not only the bar. Narrowest phone, largest text: the most lines.
          if (size === SIZES[0] && text === "150%") cut.push(...(await cutText(page, `${state.name} ${size.width}x${size.height} ${text}`)));
          measured++;
        }
      }
    }
    // The sound check card has no bar, so it is not one of the H10 views; its buttons must still hold their words.
    await page.setViewportSize(SIZES[0]);
    await DRILL_STATES.find(({ name }) => name === "check")!.go(page, m);
    await page.evaluate(() => void (document.documentElement.style.fontSize = "150%"));
    cut.push(...(await cutText(page, `check ${SIZES[0].width}x${SIZES[0].height} 150%`)));
    record("H10", { browser: browserName, lang, stopOnScreen: measured - new Set(problems).size, of: measured, barMinPx: BAR_MIN, touchMinPx: TOUCH_MIN });
    expect(problems).toEqual([]);
    expect(cut).toEqual([]);
  });
}

test("H10: nothing scrolls sideways at 320 px, or on a laptop zoomed to 200%", async ({ browser, browserName, baseURL }) => {
  // Zooming a 1280 px window to 200% leaves the page 640 CSS px, each drawn with two device pixels.
  const views = [{ viewport: { width: 320, height: 568 } }, { viewport: { width: 640, height: 360 }, deviceScaleFactor: 2 }];
  let pages = 0;
  for (const view of views) {
    for (const lang of ["en", "ms"] as const) {
      const context = await browser.newContext({ ...view, baseURL });
      const page = await context.newPage();
      await useLanguage(page, lang, baseURL!);
      for (const path of PAGES) {
        await page.goto(path);
        await expectFloor(page);
        pages++;
      }
      await context.close();
    }
  }
  record("H10", { browser: browserName, pagesWithoutSidewaysScroll: pages, views: ["320 px wide", "1280 px at 200%"] });
});
