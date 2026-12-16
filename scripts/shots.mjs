// First-screen screenshots at the sizes people use: laptop 1440 (Chromium), iPhone 13 and a 320 px phone (WebKit).
//   node scripts/shots.mjs <base-url> <out-dir> [prefix]
// Start the app first (npm run build && npm run start).
import { chromium, webkit, devices } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const [base = "http://127.0.0.1:3000", out = "shots", prefix = "shot"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const targets = [
  { name: "desktop", browser: chromium, context: { viewport: { width: 1440, height: 900 } } },
  { name: "iphone", browser: webkit, context: { ...devices["iPhone 13"] } },
  { name: "narrow", browser: webkit, context: { ...devices["iPhone 13"], viewport: { width: 320, height: 568 } } },
];
const paths = ["/", "/plan", "/teacher", "/about", "/dev"];

for (const target of targets) {
  const browser = await target.browser.launch();
  const context = await browser.newContext(target.context);
  const page = await context.newPage();
  for (const path of paths) {
    await page.goto(base + path, { waitUntil: "networkidle" });
    const file = join(out, `${prefix}-${path.slice(1) || "home"}-${target.name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log(file);
  }
  await browser.close();
}
