import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import displayData from "../../data/display.json";
import drillData from "../../data/drill.json";
import { en, expectFloor, ms, openDrill, phase, setVisibility, watch } from "./helpers";

// Read steps aloud (PRD 5.10). The browser's speechSynthesis is replaced by a fake that writes down what it is asked to do,
// so the test knows which voice was used, what text was read, and when reading was cancelled. No sound is made.
type Voice = { name: string; lang: string; localService: boolean; default: boolean };
type Log = { spoken: { text: string; voice: string | null; local: boolean | null; lang: string; rate: number; volume: number }[]; cancels: number };

const LOCAL_EN: Voice = { name: "Device English", lang: "en-US", localService: true, default: false };
const LOCAL_MS: Voice = { name: "Device Malay", lang: "ms_MY", localService: true, default: false };
const NETWORK_EN: Voice = { name: "Network English", lang: "en-US", localService: false, default: true };

/** `voices` = what the device offers; null = a browser with no speechSynthesis at all. */
async function fakeSpeech(page: Page, voices: Voice[] | null) {
  await page.addInitScript((list) => {
    const w = window as unknown as Record<string, unknown>;
    if (list === null) {
      Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined });
      return;
    }
    const log = { spoken: [] as unknown[], cancels: 0 };
    const voices = [...list];
    const listeners = new Set<() => void>();
    w.__speech = log;
    // Voices that arrive after the page opened, the way some browsers load them.
    w.__addVoice = (voice: (typeof list)[number]) => {
      voices.push(voice);
      listeners.forEach((fn) => fn());
    };
    class Utterance {
      voice: { name: string; localService: boolean } | null = null;
      lang = "";
      rate = 1;
      volume = 1;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {}
    }
    const fake = {
      getVoices: () => voices,
      speak: (u: Utterance) => log.spoken.push({ text: u.text, voice: u.voice?.name ?? null, local: u.voice?.localService ?? null, lang: u.lang, rate: u.rate, volume: u.volume }),
      cancel: () => void log.cancels++,
      addEventListener: (_type: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_type: string, fn: () => void) => listeners.delete(fn),
    };
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: fake });
    Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, writable: true, value: Utterance });
  }, voices);
}

const speech = (page: Page) => page.evaluate(() => (window as unknown as { __speech: Log }).__speech);
const panel = (page: Page) => page.getByTestId("display-panel");
const speechGroup = (page: Page, m = en) => panel(page).getByRole("group", { name: m.display.speech.label });
const readButton = (page: Page, m = en) => page.getByRole("button", { name: m.drill.read.start, exact: true });
const stopReading = (page: Page, m = en) => page.getByRole("button", { name: m.drill.read.stop, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function turnOn(page: Page, m = en) {
  await page.goto("/");
  await page.getByRole("button", { name: m.nav.display, exact: true }).click();
  await speechGroup(page, m).getByText(m.display.speech.on, { exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-speech", "on");
  await page.keyboard.press("Escape");
}

/** What a step shows, as the voice should read it: heading, then the sentence. */
const said = (...parts: string[]) => parts.map((p) => (/[.!?:]$/.test(p) ? p : `${p}.`)).join(" ");
const stepWords = (id: string, m = en, variant: { title?: string; body?: string } = {}) => {
  const texts = m.drill.steps[id as keyof typeof m.drill.steps] as Record<string, string>;
  return said(texts[variant.title ?? "title"], texts[variant.body ?? "body"]);
};

async function startRunning(page: Page, levels: Record<string, number>) {
  await openDrill(page, levels);
  await page.getByRole("button", { name: en.home.start }).click();
  await expect(phase(page)).toHaveAttribute("data-phase", "running");
}

test("off until turned on: a step has no read button and nothing is spoken", async ({ page }) => {
  const log = watch(page);
  await fakeSpeech(page, [LOCAL_EN]);
  await startRunning(page, { crowd: 2 });
  await expect(page.getByTestId("drill-step")).toHaveAttribute("data-step", "1");
  await expect(page.getByTestId("read-step")).toHaveCount(0);
  expect(await speech(page)).toEqual({ spoken: [], cancels: 0 });
  log.expectClean();
});

test("with no voice on this device for the page language, the setting is not offered", async ({ page }) => {
  for (const voices of [null, [], [NETWORK_EN], [{ ...LOCAL_MS, lang: "id-ID" }]]) {
    await page.goto("about:blank");
    await fakeSpeech(page, voices);
    await page.goto("/");
    await page.getByRole("button", { name: en.nav.display, exact: true }).click();
    await expect(panel(page)).toBeVisible();
    await expect(speechGroup(page), JSON.stringify(voices)).toHaveCount(0);
    await expect(page.getByTestId("speech-note")).toHaveCount(0);
  }
});

test("a voice that arrives after the page opened is found, and the Malay page asks for a Malay voice", async ({ page }) => {
  await fakeSpeech(page, [{ ...LOCAL_MS, lang: "id-ID" }]);
  await page.goto("/");
  await page.getByRole("button", { name: en.nav.display, exact: true }).click();
  await expect(speechGroup(page)).toHaveCount(0);
  await page.evaluate((voice) => (window as unknown as { __addVoice: (v: Voice) => void }).__addVoice(voice), LOCAL_EN);
  await expect(speechGroup(page)).toBeVisible();
  await expect(page.getByTestId("speech-note")).toHaveText(en.display.speech.note);

  await page.getByRole("button", { name: "BM" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  await page.getByRole("button", { name: ms.nav.display, exact: true }).click();
  await expect(speechGroup(page, ms)).toHaveCount(0);
  await page.evaluate((voice) => (window as unknown as { __addVoice: (v: Voice) => void }).__addVoice(voice), LOCAL_MS);
  await expect(speechGroup(page, ms)).toBeVisible();
});

test("on: the button reads the step once with the device voice, and Stop reading, Next, Back, hiding, Esc and Stop all cancel it", async ({ page }) => {
  const log = watch(page);
  await fakeSpeech(page, [NETWORK_EN, LOCAL_EN, { ...LOCAL_EN, name: "Device default", default: true }]);
  await turnOn(page);
  await startRunning(page, { crowd: 2 });
  expect((await speech(page)).spoken, "nothing is read before the button is pressed").toEqual([]);

  // H5 stays true: Next is the first Tab and Stop the second; Read this step comes after them.
  await expect(page.getByTestId("drill-step").getByRole("heading")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, en.drill.next)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, en.drill.stop)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(readButton(page)).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(stopReading(page)).toBeVisible();
  const first = await speech(page);
  expect(first.spoken).toEqual([{ text: stepWords(drillData.steps[0].id), voice: "Device default", local: true, lang: "en-US", rate: displayData.readAloud.rate, volume: displayData.readAloud.volume }]);

  /** Press Read, do `action`, and expect one more cancel than before it. */
  const cancels = async (name: string, action: () => Promise<void>) => {
    await readButton(page).click();
    await expect(stopReading(page)).toBeVisible();
    const before = (await speech(page)).cancels;
    await action();
    expect((await speech(page)).cancels, name).toBeGreaterThan(before);
  };
  const before = (await speech(page)).cancels;
  await stopReading(page).click();
  expect((await speech(page)).cancels, "Stop reading").toBeGreaterThan(before);
  await expect(readButton(page)).toBeVisible();

  await cancels("Next", () => button(page, en.drill.next).click());
  await expect(page.getByTestId("drill-step")).toHaveAttribute("data-step", "2");
  await expect(readButton(page), "a new step starts silent").toBeVisible();
  await cancels("Back", () => button(page, en.drill.back).click());
  await expect(page.getByTestId("drill-step")).toHaveAttribute("data-step", "1");
  await cancels("page hidden", () => setVisibility(page, "hidden"));
  await setVisibility(page, "visible");
  await expect(phase(page)).toHaveAttribute("data-phase", "paused");
  await button(page, en.drill.carryOn).click();
  await expect(phase(page)).toHaveAttribute("data-phase", "running");
  await cancels("Esc", () => page.keyboard.press("Escape"));
  await expect(phase(page)).toHaveAttribute("data-phase", "stopped");

  await startRunning(page, { crowd: 2 });
  await cancels("Stop", () => button(page, en.drill.stop).click());
  await expect(phase(page)).toHaveAttribute("data-phase", "stopped");
  expect((await speech(page)).spoken.every((s) => s.local === true), "never a network voice").toBe(true);
  log.expectClean();
});

test("alone in the hallway, the voice reads the words the screen shows for that", async ({ page }) => {
  await fakeSpeech(page, [LOCAL_EN]);
  await turnOn(page);
  await startRunning(page, {});
  const walkOut = drillData.steps.findIndex((s) => s.id === "walk-out") + 1;
  for (let step = 1; step < walkOut; step++) await button(page, en.drill.next).click();
  await expect(page.getByTestId("drill-step")).toHaveAttribute("data-step", String(walkOut));
  await readButton(page).click();
  await expect(stopReading(page)).toBeVisible();
  expect((await speech(page)).spoken.map((s) => s.text)).toEqual([stepWords("walk-out", en, { title: "titleAlone", body: "bodyAlone" })]);
});

test("on, in Malay, at 320 px: nothing sticks out, and axe finds nothing wrong while reading", async ({ page, baseURL }) => {
  await fakeSpeech(page, [LOCAL_EN, LOCAL_MS]);
  await turnOn(page);
  await page.context().addCookies([{ name: "lang", value: "ms", url: baseURL! }]);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openDrill(page, { sound: 0, crowd: 2 }, ms);
  await page.getByRole("button", { name: ms.home.start }).click();
  await expect(phase(page)).toHaveAttribute("data-phase", "running");
  await readButton(page, ms).click();
  await expect(stopReading(page, ms)).toBeVisible();
  expect((await speech(page)).spoken.map((s) => s.voice)).toEqual(["Device Malay"]);
  await expectFloor(page);
  // An ordinary accessibility test. It is not one of the H4 states, so the H4 count in docs/EVIDENCE.md stays the same.
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"]).analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
});

test("Forget everything turns reading aloud off again", async ({ page }) => {
  await fakeSpeech(page, [LOCAL_EN]);
  await turnOn(page);
  await page.getByRole("button", { name: en.nav.display, exact: true }).click();
  await panel(page).getByRole("button", { name: en.display.forget }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-speech", /.*/);
  await expect(speechGroup(page).getByRole("radio", { name: en.display.speech.off })).toBeChecked();
});

