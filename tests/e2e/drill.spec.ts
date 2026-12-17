import { expect, test, type Page } from "@playwright/test";
import drillData from "../../data/drill.json";
import { dialUp as up, en, expectFloor, fill, phase, setVisibility, watch } from "./helpers";

// The drill itself (PRD 5.5 to 5.7): waiting, eight steps, Stop, and the screen after. Once with the mouse,
// once with the keyboard only. The step texts are read from the data and message files, never typed here.
const STEPS = drillData.steps.map((s) => s.id);
const step = (page: Page) => page.getByTestId("drill-step");
const bar = (page: Page) => page.getByTestId("drill-bar");

/**
 * Records, as `window.focusGap`, the milliseconds from the button named `name` leaving the page to the next heading
 * taking focus. A heading focused in the same update that removed the button leaves it undefined.
 */
async function timeFirstFocus(page: Page, name: string) {
  await page.evaluate((name) => {
    const w = window as unknown as { focusGap?: number };
    let gone = 0;
    const button = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === name);
    new MutationObserver((_, observer) => {
      if (button && !button.isConnected) {
        gone = performance.now();
        observer.disconnect();
      }
    }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener("focusin", (e) => {
      if (gone && w.focusGap === undefined && (e.target as Element).matches("h1, h2")) w.focusGap = performance.now() - gone;
    });
  }, name);
}

async function open(page: Page) {
  await page.goto("/");
  await expect(page.locator("[data-ready]")).toBeAttached();
}

/** Stop is wholly inside the screen, bottom right, and the menu is gone. */
async function expectDrillScreen(page: Page) {
  const stop = bar(page).getByRole("button", { name: en.drill.stop });
  await expect(stop).toBeInViewport({ ratio: 1 });
  const box = (await stop.boundingBox())!;
  const view = page.viewportSize()!;
  expect(box.y + box.height).toBeLessThanOrEqual(view.height);
  expect(box.x + box.width).toBeGreaterThan(view.width / 2);
  await expect(page.locator("header[data-chrome]")).toBeHidden();
  await expect(page.locator("footer[data-chrome]")).toBeHidden();
  await expect(page.getByTestId("practice-strip")).toBeVisible();
  await expectFloor(page);
}

test("the whole drill with the mouse: eight steps in order, Finish, the question, and back to the same dials", async ({ page }) => {
  const log = watch(page);
  await open(page);
  await up(page, "crowd").click();
  await timeFirstFocus(page, en.home.start);
  await page.getByRole("button", { name: en.home.start }).click();
  await expect(phase(page)).toHaveAttribute("data-phase", "running");
  // Sound at zero: the drill says it is running, silently.
  await expect(page.getByTestId("silent")).toHaveText(en.drill.silent);
  // No sound to turn down when the drill began without it.
  await expect(page.getByRole("button", { name: en.drill.quieter })).toHaveCount(0);
  const back = page.getByRole("button", { name: en.drill.back, exact: true });
  await expect(back).toHaveAttribute("aria-disabled", "true");

  const youAt: number[] = [];
  for (const [i, id] of STEPS.entries()) {
    await expect(step(page)).toHaveAttribute("data-step", String(i + 1));
    await expect(step(page).getByText(fill(en.drill.stepOf, { n: i + 1, total: STEPS.length }))).toBeVisible();
    const heading = page.getByRole("heading", { level: 2, name: en.drill.steps[id].title });
    await expect(heading).toBeFocused();
    await expect(step(page).getByText(en.drill.steps[id].body)).toBeVisible();
    youAt.push(Number(await page.getByTestId("scene").getAttribute("data-you")));
    if (i === 0) {
      await expectDrillScreen(page);
      // The first heading takes focus only after the Start button has left the page. Focused in the same update,
      // Orca with Firefox announced nothing (docs/SCREEN-READER-ORCA.md).
      const gap = await page.evaluate(() => (window as unknown as { focusGap?: number }).focusGap);
      expect(gap, "the heading took focus in the same update that removed Start").toBeGreaterThanOrEqual(drillData.focus.afterMountMs - 20);
    }
    const last = i === STEPS.length - 1;
    await bar(page).getByRole("button", { name: last ? en.drill.finish : en.drill.next }).click();
  }
  // The student walks out and back towards the door at the end, never jumping back before the meeting place.
  expect(youAt.slice(0, 7)).toEqual([...youAt.slice(0, 7)].sort((a, b) => a - b));

  await expect(phase(page)).toHaveAttribute("data-phase", "after");
  await expect(page.getByRole("heading", { name: en.drill.after.title })).toBeFocused();
  await expect(page.locator("header[data-chrome]")).toBeVisible();
  await expect(page.getByTestId("volume-up")).toHaveCount(0);
  await page.getByRole("button", { name: en.drill.after.feel.bit }).click();
  await expect(page.getByTestId("feel-reply")).toHaveText(en.drill.after.reply.bit);
  // Only dials above zero can be turned down, and never up.
  await page.getByRole("button", { name: fill(en.dials.down, { dial: en.dials.crowd.label }) }).click();
  await expect(page.getByTestId("feel-reply")).toHaveText(en.drill.after.reply.bitZero);
  await page.getByRole("button", { name: en.drill.after.feel.okay }).click();
  await expect(page.getByTestId("feel-reply")).toHaveText(en.drill.after.reply.okay);
  await expect(page.getByRole("link", { name: en.drill.plan })).toHaveAttribute("href", "/plan");
  // Only one Make my plan on this screen: the links under the start screen step aside.
  await page.getByRole("button", { name: en.check.back }).click();
  await expect(phase(page)).toHaveAttribute("data-phase", "ready");
  await expect(page.getByTestId("dial-crowd").getByRole("slider")).toHaveValue("0");
  // The heading's late focus never takes focus back from a control the student has already moved to.
  await page.evaluate(({ start, stop }) => new Promise<void>((done) => {
    [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === start)!.click();
    const wait = () => {
      const button = [...document.querySelectorAll("[data-testid=drill-bar] button")].find((b) => b.textContent?.trim() === stop);
      if (button) {
        (button as HTMLElement).focus();
        done();
      } else requestAnimationFrame(wait);
    };
    wait();
  }), { start: en.home.start, stop: en.drill.stop });
  await page.waitForTimeout(drillData.focus.afterMountMs * 3);
  await expect(bar(page).getByRole("button", { name: en.drill.stop })).toBeFocused();
  log.expectClean();
});

test("with the keyboard only: Start, Tab order Next → Stop → Back → Turn the sound down, and Esc stops", async ({ page }) => {
  const log = watch(page);
  await open(page);
  await up(page, "sound").focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: en.home.start }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: en.check.title })).toBeFocused();
  await page.getByRole("button", { name: en.check.done }).focus();
  await page.keyboard.press("Enter");
  await expect(phase(page)).toHaveAttribute("data-phase", "running");
  await expect(page.getByRole("heading", { name: en.drill.steps[STEPS[0]].title })).toBeFocused();

  // From the step heading, Tab reaches the controls in the order the PRD sets.
  const order = [en.drill.next, en.drill.stop, en.drill.back, en.drill.quieter];
  for (const name of order) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name, exact: true })).toBeFocused();
  }
  // Turning the sound down to zero leaves the button in its place, saying the sound is off.
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: en.drill.soundIsOff })).toBeFocused();
  await expect(page.getByRole("button", { name: en.drill.soundIsOff })).toHaveAttribute("aria-disabled", "true");

  // Next with the keyboard, then Esc is Stop.
  await page.getByRole("button", { name: en.drill.next }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: en.drill.steps[STEPS[1]].title })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(phase(page)).toHaveAttribute("data-phase", "stopped");
  await expect(page.getByRole("heading", { name: en.drill.stopped.title })).toBeFocused();
  await expect(page.getByText(en.drill.stopped.body)).toBeVisible();
  // The drill began with sound, so the volume reminder shows.
  await expect(page.getByTestId("volume-up")).toHaveText(en.drill.volumeUp);
  await page.getByRole("button", { name: en.check.back }).focus();
  await page.keyboard.press("Enter");
  await expect(phase(page)).toHaveAttribute("data-phase", "ready");
  log.expectClean();
});

test("with Crowd at zero, the line-up and walk-out texts match a scene with only the student and the teacher", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: en.home.start }).click();
  const lineUp = STEPS.indexOf("line-up");
  for (let i = 0; i < lineUp; i++) await bar(page).getByRole("button", { name: en.drill.next }).click();
  await expect(step(page).getByText(en.drill.steps["line-up"].bodyAlone)).toBeVisible();
  await bar(page).getByRole("button", { name: en.drill.next }).click();
  await expect(page.getByRole("heading", { name: en.drill.steps["walk-out"].titleAlone })).toBeFocused();
  await expect(step(page).getByText(en.drill.steps["walk-out"].bodyAlone)).toBeVisible();
});

test("waiting: the countdown, Start it now, a hidden page pauses, and Carry on resumes", async ({ page }) => {
  const log = watch(page);
  await open(page);
  await up(page, "surprise").click();
  await page.getByRole("button", { name: en.home.start }).click();
  await expect(phase(page)).toHaveAttribute("data-phase", "waiting");
  await expect(page.getByRole("heading", { name: en.drill.wait.countdown })).toBeFocused();
  await expect(page.getByTestId("countdown")).toBeVisible();
  // While waiting there is no Next, only Stop.
  await expect(bar(page).getByRole("button")).toHaveText([en.drill.stop]);
  await expectDrillScreen(page);

  // The page is hidden: the clock waits. Coming back shows Carry on, never the alarm.
  await setVisibility(page, "hidden");
  await expect(phase(page)).toHaveAttribute("data-phase", "paused");
  await setVisibility(page, "visible");
  await expect(page.getByRole("heading", { name: en.drill.paused })).toBeFocused();
  await expect(phase(page)).toHaveAttribute("data-phase", "paused");
  await page.getByRole("button", { name: en.drill.carryOn }).click();
  await expect(phase(page)).toHaveAttribute("data-phase", "waiting");

  await page.getByRole("button", { name: en.drill.wait.now }).click();
  await expect(phase(page)).toHaveAttribute("data-phase", "running");
  await expect(page.getByRole("heading", { name: en.drill.steps[STEPS[0]].title })).toBeFocused();
  log.expectClean();
});

test("the longest surprise shows no clock, and a 10 second countdown starts the drill by itself", async ({ page }) => {
  await open(page);
  for (let i = 0; i < 4; i++) await up(page, "surprise").click();
  await page.getByRole("button", { name: en.home.start }).click();
  await expect(page.getByText(en.drill.wait.fiveBody)).toBeVisible();
  await expect(page.getByTestId("countdown")).toHaveCount(0);
  await expect(page.getByTestId("time-bar")).toHaveCount(0);
  await page.getByRole("button", { name: en.drill.stop }).click();
  await page.getByRole("button", { name: en.check.back }).click();

  for (let i = 0; i < 3; i++) await page.getByTestId("dial-surprise").getByRole("button", { name: fill(en.dials.down, { dial: en.dials.surprise.label }) }).click();
  await page.getByRole("button", { name: en.home.start }).click();
  await expect(phase(page)).toHaveAttribute("data-phase", "waiting");
  await expect(phase(page)).toHaveAttribute("data-phase", "running");
});
