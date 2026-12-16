import { expect, test, type Page } from "@playwright/test";
import planData from "../../data/plan.json";
import { en, fill, ms, record } from "./helpers";

// H9, the printed plan. page.pdf() exists in Chromium only, so playwright.config.ts runs this file there and nowhere else.
const up = (page: Page, id: string) => page.getByTestId(`dial-${id}`).getByRole("button", { name: fill(en.dials.up, { dial: en.dials[id].label }) });

/** Every field at its longest, with long words. */
async function fillAll(page: Page) {
  const p = planData.plan;
  const long = (n: number) => "Wwwwwww ".repeat(Math.ceil(n / 8)).slice(0, n);
  await page.getByTestId("plan-name").fill(long(p.nameMax));
  for (const box of await page.getByTestId("plan-form").locator("input[type=checkbox]").all()) await box.check();
  await page.getByTestId("plan-form").locator("input[type=radio]").last().check();
  await page.getByTestId("plan-helps-other").fill(long(p.helpsOtherMax));
  await page.getByTestId("plan-walk-with").fill(long(p.walkWithMax));
  await page.getByTestId("plan-meet-at").fill(long(p.meetAtMax));
  await page.getByTestId("plan-signal-other").fill(long(p.signalOtherMax));
}

test("H9: the full plan prints on exactly one A4 and one Letter page, EN and BM, at 150% text in Dim", async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: "dark" });
  // A drill first, so the practiced box exists too.
  await page.goto("/");
  await expect(page.locator("[data-ready]")).toBeAttached();
  await up(page, "sound").click();
  await page.getByRole("button", { name: en.home.start }).click();
  await page.getByRole("button", { name: en.check.soundOff }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: en.drill.plan }).click();
  await expect(page.getByTestId("plan-practiced")).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "dim";
    document.documentElement.style.fontSize = "150%";
  });
  const counts: string[] = [];
  for (const lang of ["EN", "BM"]) {
    if (lang === "BM") await page.getByRole("button", { name: "BM" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText((lang === "BM" ? ms : en).plan.title);
    await fillAll(page);
    await expect(page.getByTestId("print-copy").locator("section")).toHaveCount(7);
    for (const format of ["A4", "Letter"] as const) {
      const pdf = await page.pdf({ format, printBackground: true });
      const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
      counts.push(`${lang} ${format}: ${pages}`);
      await info.attach(`plan-${lang}-${format}.pdf`, { body: pdf, contentType: "application/pdf" });
    }
    // One page must not mean a cut-off page: the sheet on paper shows everything in it.
    await page.emulateMedia({ media: "print" });
    const hidden = await page.getByTestId("print-copy").locator(".qd-sheet").evaluate((el) => el.scrollHeight - el.clientHeight);
    expect(hidden, `${lang}: px of the plan cut off on paper`).toBeLessThanOrEqual(1);
    await page.emulateMedia({ media: null }); // back to normal; "screen" would also apply to page.pdf()
  }
  record("H9", { browser: "chromium", pages: counts });
  expect(counts).toEqual(["EN A4: 1", "EN Letter: 1", "BM A4: 1", "BM Letter: 1"]);
});
