import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
// @ts-expect-error plain JavaScript, shared with the unit test
import { flashDetector } from "../../scripts/flash-check.mjs";
import { dialUp, en, openDrill, phase, record } from "./helpers";

// H6: nothing flashes. Every frame Chromium draws during a whole drill with all dials at the top is recorded and
// checked against WCAG 2.3.1. Recording frames needs the Chromium debugging protocol, so this file runs there only.
const CELL = 4; // CSS px per measured cell
const SECONDS = 60;
// Seconds between two presses. Each press may change the whole screen, so three presses within a second would be counted
// as a flash that the presses make, not the page. Nobody reads a card and presses its button faster than this.
const BETWEEN_PRESSES = 1.2;
const VIEWS = [{ width: 1440, height: 900 }, { width: 390, height: 664 }];

/** Records the page while `run` plays, and measures each frame in a second, empty page. */
async function watchFrames(page: Page, run: () => Promise<void>) {
  const { width, height } = page.viewportSize()!;
  const columns = Math.floor(width / CELL), rows = Math.floor(height / CELL);
  const detector: { add: (frame: { at: number; rgb: Buffer }) => void; result: () => { frames: number; seconds: number; flashes: { at: number; box: number[]; share: number }[]; largestShareOfLimit: number } } = flashDetector({ columns, rows, cell: CELL });
  const lab = await page.context().newPage();
  const client = await page.context().newCDPSession(page);
  await page.bringToFront();
  let measured = Promise.resolve();
  let recording = true;
  client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    if (!recording) return;
    void client.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    measured = measured.then(async () => {
      const cells = await lab.evaluate(async ([image, w, h]) => {
        const bytes = Uint8Array.from(atob(image as string), (c) => c.charCodeAt(0));
        const picture = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
        const ink = new OffscreenCanvas(w as number, h as number).getContext("2d", { willReadFrequently: true })!;
        ink.imageSmoothingQuality = "high";
        ink.drawImage(picture, 0, 0, w as number, h as number);
        const rgba = ink.getImageData(0, 0, w as number, h as number).data;
        let out = "";
        for (let i = 0; i < rgba.length; i += 4) out += String.fromCharCode(rgba[i], rgba[i + 1], rgba[i + 2]);
        return btoa(out);
      }, [data, columns, rows] as const);
      detector.add({ at: metadata.timestamp!, rgb: Buffer.from(cells, "base64") });
    });
  });
  await client.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  const began = Date.now();
  await run();
  const seconds = (Date.now() - began) / 1000;
  recording = false;
  await client.send("Page.stopScreencast");
  await measured;
  await lab.close();
  return { view: `${width}x${height}`, recordedS: Math.round(seconds), ...detector.result() };
}

/** The whole drill at 4 / 4 / 4: the dials go up on camera, the alarm starts at once, eight steps, until 60 s are over. */
async function wholeDrill(browser: Browser, baseURL: string, theme: "light" | "dim", viewport: { width: number; height: number }) {
  const context = await browser.newContext({ baseURL, viewport, colorScheme: theme === "dim" ? "dark" : "light" });
  const page = await context.newPage();
  await openDrill(page);
  const result = await watchFrames(page, async () => {
    const until = Date.now() + SECONDS * 1000;
    const press = async (button: Locator) => {
      await button.click();
      await page.waitForTimeout(BETWEEN_PRESSES * 1000);
    };
    await openDrill(page);
    await page.waitForTimeout(BETWEEN_PRESSES * 1000);
    for (const dial of ["sound", "surprise", "crowd"]) for (let level = 0; level < 4; level++) await press(dialUp(page, dial, en));
    await page.waitForTimeout(2000); // the crowd walks in
    await press(page.getByRole("button", { name: en.home.start }));
    await press(page.getByRole("button", { name: en.check.done }));
    await press(page.getByRole("button", { name: en.drill.wait.now }));
    for (let left = 8; left > 0; left--) {
      await expect(phase(page)).toHaveAttribute("data-phase", "running");
      await page.waitForTimeout(Math.max(BETWEEN_PRESSES * 1000, (until - Date.now()) / (left + 1)));
      await page.getByRole("button", { name: left > 1 ? en.drill.next : en.drill.finish, exact: true }).click();
    }
    await expect(phase(page)).toHaveAttribute("data-phase", "after");
    await page.waitForTimeout(Math.max(0, until - Date.now()));
  });
  await context.close();
  return result;
}

for (const theme of ["light", "dim"] as const) {
  test(`H6: no flash in ${SECONDS} s of drill with every dial at the top, ${theme}`, async ({ browser, baseURL }) => {
    test.setTimeout(240_000); // a one-minute recording, then every frame is measured
    const results = await Promise.all(VIEWS.map((view) => wholeDrill(browser, baseURL!, theme, view)));
    for (const { flashes, ...result } of results) {
      record("H6", { theme, betweenPressesS: BETWEEN_PRESSES, flashes: flashes.length, ...result });
      expect(result.frames, "the recording has the movement in it").toBeGreaterThan(100);
      expect(result.recordedS).toBeGreaterThanOrEqual(SECONDS);
      expect(flashes, `flashes: seconds, place and share of the limit, ${result.view}`).toEqual([]);
    }
  });
}

test("the recording notices a page that does flash", async ({ page }) => {
  await page.goto("/about");
  const { flashes } = await watchFrames(page, async () => {
    await page.evaluate(() => {
      const box = document.body.appendChild(document.createElement("div"));
      box.style.cssText = "position:fixed;inset:0 auto auto 0;width:200px;height:200px;background:black;z-index:9";
      setInterval(() => (box.style.background = box.style.background === "black" ? "white" : "black"), 200);
    });
    await page.waitForTimeout(3000);
  });
  expect(flashes.length).toBeGreaterThan(0);
});
