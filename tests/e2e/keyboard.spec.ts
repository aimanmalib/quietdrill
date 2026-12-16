import { expect, test, type Page } from "@playwright/test";
import { en, openDrill, phase, record, setVisibility, watch } from "./helpers";

// H5: a student with only a keyboard goes from the first screen to the print preview. Nothing here clicks or moves the
// focus by script: every control is reached with Tab.
const FAR = 80; // more Tab presses than any page has controls

async function tabTo(page: Page, target: ReturnType<Page["locator"]>) {
  for (let i = 0; i <= FAR; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return i;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab never reached ${target}`);
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("H5: the whole way with the keyboard only, from the first screen to the print preview", async ({ page, browserName }) => {
  const log = watch(page);
  await page.addInitScript(() => {
    (window as unknown as { printed: number }).printed = 0;
    window.print = () => void (window as unknown as { printed: number }).printed++;
  });
  await openDrill(page);
  const press = async (target: ReturnType<Page["locator"]>, key = "Enter") => {
    await tabTo(page, target);
    await page.keyboard.press(key);
  };
  // The native slider: one arrow press is one level.
  await press(page.getByTestId("dial-sound").getByRole("slider"), "ArrowRight");
  await expect(page.getByTestId("dial-sound").getByRole("slider")).toHaveValue("1");
  await press(button(page, en.home.start));
  await expect(page.getByRole("heading", { name: en.check.title })).toBeFocused();
  await press(button(page, en.check.done));

  let nextTabs = 0;
  for (let step = 1; step <= 8; step++) {
    await expect(page.getByTestId("drill-step")).toHaveAttribute("data-step", String(step));
    await expect(page.getByTestId("drill-step").getByRole("heading")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(button(page, step === 8 ? en.drill.finish : en.drill.next), "Next is the first Tab").toBeFocused();
    await page.keyboard.press("Tab");
    await expect(button(page, en.drill.stop), "Stop is the second Tab").toBeFocused();
    nextTabs++;
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
  }
  await expect(phase(page)).toHaveAttribute("data-phase", "after");
  await press(page.getByRole("link", { name: en.drill.plan }));
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.plan.title);
  await tabTo(page, page.getByTestId("plan-name"));
  await page.keyboard.type("Sam");
  await press(page.getByTestId("plan-form").locator("input[type=checkbox]").first(), "Space");
  await expect(page.locator("main").getByTestId("sheet-name")).toHaveText("Sam");
  await press(button(page, en.plan.print));
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  record("H5", { browser: browserName, from: "first screen", to: "print preview", stepsWithNextFirstStopSecond: nextTabs });
  log.expectClean();
});

test("H5: Esc works in the volume check, while waiting, in the drill and while paused", async ({ page, browserName }) => {
  const worked: string[] = [];
  const esc = async (from: string, to: string) => {
    await expect(phase(page)).toHaveAttribute("data-phase", from);
    await page.keyboard.press("Escape");
    await expect(phase(page)).toHaveAttribute("data-phase", to);
    worked.push(from);
  };
  await openDrill(page, { sound: 1 });
  await button(page, en.home.start).click();
  await esc("check", "ready"); // nothing plays yet, so Esc goes back to the dials

  await openDrill(page, { surprise: 4 });
  await button(page, en.home.start).click();
  await esc("waiting", "stopped");

  for (const paused of [false, true]) {
    await openDrill(page);
    await button(page, en.home.start).click();
    if (paused) {
      await expect(phase(page)).toHaveAttribute("data-phase", "running");
      await setVisibility(page, "hidden");
      await setVisibility(page, "visible");
    }
    await esc(paused ? "paused" : "running", "stopped");
  }
  record("H5", { browser: browserName, esc: worked });
});
