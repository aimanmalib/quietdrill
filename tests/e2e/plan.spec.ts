import { expect, test, type Page } from "@playwright/test";
import drillData from "../../data/drill.json";
import planData from "../../data/plan.json";
import { en, expectFloor, fill, ms, watch } from "./helpers";

// My plan, the teacher's link and the printed page (PRD 5.2, 5.6, 5.8, 7.4; H5 and H9).
// Values typed here are test fixtures; labels and limits are read from the message and data files.
const rules = planData.setup;
const STEPS = drillData.steps.map((s) => s.id);
const phase = (page: Page) => page.locator("section[data-phase]");
const up = (page: Page, id: string) => page.getByTestId(`dial-${id}`).getByRole("button", { name: fill(en.dials.up, { dial: en.dials[id].label }) });
const SETUP = { meetAt: "The big oak by the gate", leader: "Ms. Rivera", note: "Bring your ear muffs if you like." };

/** A future date as YYYY-MM-DD, in the browser's own time zone. */
const inDays = (page: Page, days: number) =>
  page.evaluate((n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, days);

async function makeLink(page: Page) {
  await page.goto("/teacher");
  await page.getByTestId("setup-alarm").selectOption("bell");
  await page.getByTestId("setup-meet-at").fill(SETUP.meetAt);
  await page.getByTestId("setup-leader").fill(SETUP.leader);
  await page.getByTestId("setup-minutes").selectOption("10");
  await page.getByTestId("setup-date").fill(await inDays(page, 3));
  await page.getByTestId("setup-time").selectOption("morning");
  await page.getByTestId("setup-note").fill(SETUP.note);
  const link = await page.getByTestId("setup-link").inputValue();
  expect(link).toMatch(/\/#s=[\w-]+$/);
  return link;
}

test("a teacher's link fills in the start screen, the alarm, three steps and the plan, and never a dial", async ({ page }) => {
  const log = watch(page);
  const link = await makeLink(page);
  await expect(page.getByTestId("qr")).toBeVisible();
  const modules = Number(await page.getByTestId("qr").getAttribute("data-modules"));
  expect(modules).toBeGreaterThan(20);
  await expectFloor(page);

  await page.goto(link);
  await expect(page.locator("[data-ready]")).toBeAttached();
  const note = page.getByTestId("link-note");
  await expect(note).toContainText(en.link.came);
  await expect(note).toContainText(fill(en.link.note, { note: SETUP.note }));
  await expect(note).toContainText(en.link.next.split("{when}")[0]);
  for (const id of ["sound", "surprise", "crowd"]) await expect(page.getByTestId(`dial-${id}`).getByRole("slider")).toHaveValue("0");
  await up(page, "sound").click();
  await expect(page.getByRole("combobox", { name: en.alarm.label })).toHaveValue("bell");
  await expectFloor(page);

  // Sound off again, so the drill starts without the volume check.
  await page.getByTestId("dial-sound").getByRole("button", { name: fill(en.dials.down, { dial: en.dials.sound.label }) }).click();
  await page.getByRole("button", { name: en.home.start }).click();
  const extras: Record<string, string> = {
    "line-up": fill(en.link.leader, { leader: SETUP.leader }),
    "meeting-place": fill(en.link.place, { place: SETUP.meetAt }),
    names: fill(en.link.minutes, { n: 10 }),
  };
  for (const id of STEPS) {
    await expect(page.getByRole("heading", { level: 2 })).toBeFocused();
    if (extras[id]) await expect(page.getByTestId("step-extra")).toHaveText(extras[id]);
    else await expect(page.getByTestId("step-extra")).toHaveCount(0);
    await page.getByRole("button", { name: id === STEPS.at(-1) ? en.drill.finish : en.drill.next }).click();
  }
  await expect(phase(page)).toHaveAttribute("data-phase", "after");
  await page.getByRole("link", { name: en.drill.plan }).click();
  await expect(page).toHaveURL(/\/plan#s=/);
  await expect(page.getByTestId("plan-meet-at")).toHaveValue(SETUP.meetAt);
  await expect(page.getByTestId("plan-practiced")).toBeVisible();
  log.expectClean();
});

test("a broken link says so and the page still works; an empty /plan has no practiced box", async ({ page }) => {
  const log = watch(page);
  await page.goto("/#s=bm90LWpzb24");
  await expect(page.getByTestId("link-broken")).toHaveText(en.link.broken);
  await expect(page.getByTestId("link-note")).toHaveCount(0);
  await expect(page.getByRole("button", { name: en.home.start })).toBeVisible();
  await page.goto("/plan");
  await expect(page.getByTestId("plan-form")).toBeVisible();
  await expect(page.getByTestId("plan-practiced")).toHaveCount(0);
  // Only the boxes to tick are on an empty plan.
  await expect(page.locator("main").getByTestId("plan-sheet").locator("section")).toHaveCount(1);
  await expectFloor(page);
  log.expectClean();
});

test("a link too long for a QR code says to copy it instead", async ({ page }) => {
  await page.goto("/teacher");
  await page.getByTestId("setup-note").fill("火".repeat(rules.noteMax));
  await page.getByTestId("setup-meet-at").fill("火".repeat(rules.meetAtMax));
  const link = await page.getByTestId("setup-link").inputValue();
  expect(link.length).toBeGreaterThan(rules.qrMax);
  await expect(page.getByTestId("qr-too-long")).toHaveText(en.teacher.tooLong);
  await expect(page.getByTestId("qr")).toHaveCount(0);
  await expectFloor(page);
});

test("with the keyboard only: from Stop to My plan, fill it in, and Print opens the print preview", async ({ page }) => {
  const log = watch(page);
  await page.addInitScript(() => {
    (window as unknown as { printed: number }).printed = 0;
    window.print = () => void (window as unknown as { printed: number }).printed++;
  });
  await page.goto("/");
  await expect(page.locator("[data-ready]")).toBeAttached();
  await up(page, "crowd").focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: en.home.start }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: en.drill.steps[STEPS[0]].title })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(phase(page)).toHaveAttribute("data-phase", "stopped");
  await page.getByRole("link", { name: en.drill.plan }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/plan$/);

  await page.getByTestId("plan-name").focus();
  await page.keyboard.type("Sam");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space"); // the first "what helps" box
  await page.getByTestId("plan-practiced").focus();
  await page.keyboard.press("Space");
  const sheet = page.locator("main").getByTestId("plan-sheet");
  await expect(sheet.getByTestId("sheet-name")).toHaveText("Sam");
  await expect(sheet.locator('[data-section="helps"]')).toContainText(en.plan.helps[planData.plan.helps[0]]);
  await expect(sheet.locator('[data-section="practiced"]')).toContainText(`${en.dials.crowd.label}: ${en.dials.crowd.levels.few.name}`);

  await page.getByRole("button", { name: en.plan.print }).focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  await page.getByRole("button", { name: en.plan.clear }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("plan-status")).toHaveText(en.plan.cleared);
  await expect(page.getByTestId("plan-name")).toHaveValue("");
  log.expectClean();
});

test("switching the language keeps what was typed in the plan", async ({ page }) => {
  await page.goto("/plan");
  await page.getByTestId("plan-name").fill("Sam");
  await page.getByRole("button", { name: "BM" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.plan.title);
  await expect(page.getByTestId("plan-name")).toHaveValue("Sam");
});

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

test("H9: the full plan prints on exactly one A4 and one Letter page, EN and BM, at 150% text in Dim", async ({ page, browserName }, info) => {
  test.skip(browserName !== "chromium", "page.pdf() exists in Chromium only");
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
  console.log(`H9 ${JSON.stringify(counts)}`);
  expect(counts).toEqual(["EN A4: 1", "EN Letter: 1", "BM A4: 1", "BM Letter: 1"]);
});
