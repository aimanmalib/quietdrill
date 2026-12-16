import { expect, test, type Page } from "@playwright/test";
import dialData from "../../data/dials.json";
import alarmData from "../../data/alarms.json";
import { en, expectFloor, fill, watch } from "./helpers";

// The start screen (PRD 5.2 to 5.4): three dials at zero that only the student turns up, what each one does to the
// scene, the alarm sound, and the volume check before the first drill with sound.
const LEVELS = Object.fromEntries(dialData.dials.map((d) => [d.id, d.levels])) as Record<string, { id: string }[]>;
const name = (dial: string, level: number) => en.dials[dial].levels[LEVELS[dial][level].id].name as string;
const dial = (page: Page, id: string) => page.getByTestId(`dial-${id}`);
const up = (page: Page, id: string) => dial(page, id).getByRole("button", { name: fill(en.dials.up, { dial: en.dials[id].label }) });
const down = (page: Page, id: string) => dial(page, id).getByRole("button", { name: fill(en.dials.down, { dial: en.dials[id].label }) });
const visibleScene = (page: Page) => page.getByTestId("scene").locator("svg:visible");

async function open(page: Page) {
  await page.goto("/");
  await expect(page.locator("[data-ready]")).toBeAttached();
}

test("every dial starts at zero, goes up only by the student's hand, and shows itself in the scene", async ({ page }) => {
  const log = watch(page);
  await open(page);
  const top = LEVELS.sound.length - 1;
  for (const id of ["sound", "surprise", "crowd"]) {
    const slider = dial(page, id).getByRole("slider");
    await expect(slider).toHaveValue("0");
    await expect(slider).toHaveAttribute("aria-valuetext", name(id, 0));
    await expect(down(page, id)).toHaveAttribute("aria-disabled", "true");
    // At the end of the range the button stays focusable and nothing happens.
    await down(page, id).focus();
    await page.keyboard.press("Enter");
    await expect(down(page, id)).toBeFocused();
    await expect(slider).toHaveValue("0");
  }
  const scene = visibleScene(page);
  await expect(scene.getByTestId("sound-ring")).toHaveCount(0);
  await expect(scene.getByTestId("clock-sector")).toHaveCount(0);
  await expect(scene.getByTestId("crowd")).toHaveAttribute("data-people", "0");

  for (let level = 1; level <= top; level++) {
    for (const id of ["sound", "surprise", "crowd"]) await up(page, id).click();
    await expect(dial(page, "sound").getByRole("slider")).toHaveAttribute("aria-valuetext", name("sound", level));
    await expect(scene.getByTestId("sound-ring")).toHaveCount(level);
    await expect(scene.getByTestId("clock-sector")).toHaveCount(1);
    await expect(scene.getByTestId("crowd")).toHaveAttribute("data-people", String((LEVELS.crowd[level] as unknown as { people: number }).people));
    await expect(dial(page, "crowd").getByTestId("dial-crowd-effect")).toBeVisible();
  }
  await expect(up(page, "sound")).toHaveAttribute("aria-disabled", "true");
  await expect(dial(page, "sound").getByTestId("dial-sound-value")).toHaveText(name("sound", top));
  await expectFloor(page);

  // The keyboard moves the native slider too.
  await dial(page, "surprise").getByRole("slider").focus();
  await page.keyboard.press("ArrowLeft");
  await expect(dial(page, "surprise").getByRole("slider")).toHaveAttribute("aria-valuetext", name("surprise", top - 1));

  // The Start button says what it will start.
  await expect(page.getByRole("button", { name: en.home.start })).toHaveAccessibleDescription(
    fill(en.home.startLabel, { sound: name("sound", top), surprise: name("surprise", top - 1), crowd: name("crowd", top) }),
  );

  // No memory: opening the page again means zero again.
  await page.reload();
  await expect(page.locator("[data-ready]")).toBeAttached();
  for (const id of ["sound", "surprise", "crowd"]) await expect(dial(page, id).getByRole("slider")).toHaveValue("0");
  log.expectClean();
});

test("the alarm sound appears with the sound, starts at Not sure, and offers every choice", async ({ page }) => {
  await open(page);
  const select = page.getByLabel(en.alarm.label);
  await expect(select).toHaveCount(0);
  await up(page, "sound").click();
  await expect(select).toHaveValue(alarmData.default);
  await expect(select.locator("option")).toHaveText(alarmData.choices.map((c) => en.alarm.choices[c.id]));
  await select.selectOption("bell");
  await down(page, "sound").click();
  await expect(select).toHaveCount(0);
});

test("with the sound off, Start begins at once; with sound, the volume check comes first, in the page", async ({ page }) => {
  const log = watch(page);
  await open(page);
  await page.getByRole("button", { name: en.home.start }).click();
  await expect(page.locator("section[data-phase]")).toHaveAttribute("data-phase", "running");
  await page.keyboard.press("Escape");
  await expect(page.locator("section[data-phase]")).toHaveAttribute("data-phase", "stopped");
  await page.getByRole("button", { name: en.check.back }).click();

  await up(page, "sound").click();
  await up(page, "crowd").click();
  await page.getByRole("button", { name: en.home.start }).click();
  const check = page.getByTestId("volume-check");
  await expect(check).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: en.check.title })).toBeFocused();
  await expectFloor(page);

  // The soft tone can be played and stopped.
  await check.getByRole("button", { name: en.check.play }).click();
  await check.getByRole("button", { name: en.check.stopTone }).click();
  await expect(check.getByRole("button", { name: en.check.play })).toBeVisible();

  // Back keeps the dials as they were.
  await check.getByRole("button", { name: en.check.back }).click();
  await expect(dial(page, "sound").getByRole("slider")).toHaveValue("1");
  await expect(dial(page, "crowd").getByRole("slider")).toHaveValue("1");

  // Start with sound off: the Sound dial goes to zero and the drill begins; the check is not counted as done.
  await page.getByRole("button", { name: en.home.start }).click();
  await check.getByRole("button", { name: en.check.soundOff }).click();
  await expect(page.locator("section[data-phase]")).toHaveAttribute("data-phase", "running");
  await page.getByRole("button", { name: en.drill.stop }).click();
  await page.getByRole("button", { name: en.check.back }).click();
  await expect(dial(page, "sound").getByRole("slider")).toHaveValue("0");
  await expect(page.getByRole("button", { name: en.check.again })).toHaveCount(0);

  // Done: the drill begins, and afterwards the student can ask to check again.
  await up(page, "sound").click();
  await page.getByRole("button", { name: en.home.start }).click();
  await check.getByRole("button", { name: en.check.done }).click();
  await expect(page.locator("section[data-phase]")).toHaveAttribute("data-phase", "running");
  await page.getByRole("button", { name: en.drill.stop }).click();
  await page.getByRole("button", { name: en.check.back }).click();
  await page.getByRole("button", { name: en.check.again }).click();
  await expect(page.getByText(en.check.againDone)).toBeVisible();
  await page.getByRole("button", { name: en.home.start }).click();
  await expect(check).toBeVisible();
  log.expectClean();
});
