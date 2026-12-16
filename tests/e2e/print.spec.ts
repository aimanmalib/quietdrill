import { expect, test, type Page } from "@playwright/test";
import drillData from "../../data/drill.json";
import planData from "../../data/plan.json";
import { en, fill, ms, record } from "./helpers";

// H9, the printed plan. page.pdf() exists in Chromium only, so playwright.config.ts runs this file there and nowhere else.
const up = (page: Page, id: string) => page.getByTestId(`dial-${id}`).getByRole("button", { name: fill(en.dials.up, { dial: en.dials[id].label }) });

/** Every field at its longest, with long words. */
async function fillAll(page: Page) {
  const p = planData.plan;
  const long = (n: number) => "Wwwwwww ".repeat(Math.ceil(n / 8)).slice(0, n);
  await page.getByTestId("plan-name").fill(long(p.nameMax));
  // Every box but the pictures, which add a second page on purpose (tested below).
  for (const box of await page.getByTestId("plan-form").locator("input[type=checkbox]:not([data-testid=plan-pictures])").all()) await box.check();
  await page.getByTestId("plan-form").locator("input[type=radio]").last().check();
  await page.getByTestId("plan-helps-other").fill(long(p.helpsOtherMax));
  await page.getByTestId("plan-walk-with").fill(long(p.walkWithMax));
  await page.getByTestId("plan-meet-at").fill(long(p.meetAtMax));
  await page.getByTestId("plan-signal-other").fill(long(p.signalOtherMax));
}

/** A drill first, so the practiced box exists too; then the plan page at 150% text in Dim. */
async function openPlanAfterDrill(page: Page) {
  await page.emulateMedia({ colorScheme: "dark" });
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
}

const pageCount = (pdf: Buffer) => (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

/** px of a printed sheet that would be cut off on paper. */
async function cutOff(page: Page, sheet: string) {
  await page.emulateMedia({ media: "print" });
  const hidden = await page.getByTestId("print-copy").locator(sheet).evaluate((el) => el.scrollHeight - el.clientHeight);
  await page.emulateMedia({ media: null }); // back to normal; "screen" would also apply to page.pdf()
  return hidden;
}

test("H9: the full plan prints on exactly one A4 and one Letter page, EN and BM, at 150% text in Dim", async ({ page }, info) => {
  await openPlanAfterDrill(page);
  const counts: string[] = [];
  for (const lang of ["EN", "BM"]) {
    if (lang === "BM") await page.getByRole("button", { name: "BM" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText((lang === "BM" ? ms : en).plan.title);
    await fillAll(page);
    await expect(page.getByTestId("print-copy").locator("section")).toHaveCount(7);
    for (const format of ["A4", "Letter"] as const) {
      const pdf = await page.pdf({ format, printBackground: true });
      counts.push(`${lang} ${format}: ${pageCount(pdf)}`);
      await info.attach(`plan-${lang}-${format}.pdf`, { body: pdf, contentType: "application/pdf" });
    }
    // One page must not mean a cut-off page: the sheet on paper shows everything in it.
    expect(await cutOff(page, ".qd-sheet"), `${lang}: px of the plan cut off on paper`).toBeLessThanOrEqual(1);
  }
  record("H9", { browser: "chromium", pages: counts });
  expect(counts).toEqual(["EN A4: 1", "EN Letter: 1", "BM A4: 1", "BM Letter: 1"]);
});

test("J12: with the eight steps as pictures, the plan prints on exactly two pages, A4 and Letter, EN and BM", async ({ page }, info) => {
  await openPlanAfterDrill(page);
  await expect(page.getByTestId("step-sheet")).toHaveCount(0); // off until the student ticks it
  const counts: string[] = [];
  for (const lang of ["EN", "BM"]) {
    const t = lang === "BM" ? ms : en;
    if (lang === "BM") await page.getByRole("button", { name: "BM" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.plan.title);
    await fillAll(page);
    await page.getByTestId("plan-pictures").check();
    const steps = page.getByTestId("print-copy").getByTestId("step-sheet").locator("li");
    await expect(steps).toHaveCount(drillData.steps.length);
    await expect(steps).toContainText(drillData.steps.map((s) => (t.drill.steps as Record<string, { title: string }>)[s.id].title));
    await expect(steps.locator("svg")).toHaveCount(drillData.steps.length);
    for (const format of ["A4", "Letter"] as const) {
      const pdf = await page.pdf({ format, printBackground: true });
      counts.push(`${lang} ${format}: ${pageCount(pdf)}`);
      await info.attach(`plan-pictures-${lang}-${format}.pdf`, { body: pdf, contentType: "application/pdf" });
    }
    expect(await cutOff(page, ".qd-steps"), `${lang}: px of the steps page cut off on paper`).toBeLessThanOrEqual(1);
  }
  // Unticked again, the plan is back to one page.
  await page.getByTestId("plan-pictures").uncheck();
  counts.push(`unticked A4: ${pageCount(await page.pdf({ format: "A4", printBackground: true }))}`);
  record("J12", { browser: "chromium", pages: counts });
  expect(counts).toEqual(["EN A4: 2", "EN Letter: 2", "BM A4: 2", "BM Letter: 2", "unticked A4: 1"]);
});
