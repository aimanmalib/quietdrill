import { expect, test } from "@playwright/test";
import { expectFloor, watch } from "./helpers";

// Visual floor, measured not eyeballed: no horizontal overflow (also at 320 px, also in the long language),
// every tappable thing at least 44 px, a clean console, on every page.
const PAGES = ["/", "/plan", "/teacher", "/about", "/dev"];
const NARROW = { width: 320, height: 640 };

for (const path of PAGES) {
  test(`floor ${path}`, async ({ page }) => {
    const log = watch(page);
    await page.goto(path);
    await expectFloor(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expectFloor(page);

    await page.setViewportSize(NARROW);
    await page.goto(path);
    await expectFloor(page);

    await page.getByRole("button", { name: "BM" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    await expectFloor(page);
    log.expectClean();
  });
}
