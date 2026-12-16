import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const { color } = JSON.parse(readFileSync(join(__dirname, "..", "..", "design", "tokens.json"), "utf8"));
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

test("the device chooses Light or Dim, and a choice on the page wins over the device", async ({ page }) => {
  const body = page.locator("body");
  const expectTheme = async (name: "light" | "dim") => {
    await expect(body).toHaveCSS("background-color", rgb(color[name].background));
    await expect(body).toHaveCSS("color", rgb(color[name].text));
  };
  const choose = (theme: string) => page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
  for (const [device, other] of [["light", "dim"], ["dim", "light"]] as const) {
    await page.emulateMedia({ colorScheme: device === "dim" ? "dark" : "light" });
    await page.goto("/");
    await expectTheme(device);
    await choose(other);
    await expectTheme(other);
    await choose(device);
    await expectTheme(device);
  }
});
