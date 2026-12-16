// The six README and gallery pictures (1500×1000), taken from the live site by pressing the real path, not by
// loading a URL and posing the page. Phone shots are placed on a plain card in the page's own background color.
//   node scripts/capture.mjs [base-url]        default: the url in kit.config.json
// Writes docs/images/*.png and docs/images/capture.json (the site, the deployed tag and the commit they came from).
import { chromium, webkit, devices } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const kit = JSON.parse(readFileSync(join(root, "kit.config.json"), "utf8"));
const tokens = JSON.parse(readFileSync(join(root, "design/tokens.json"), "utf8"));
const base = (process.argv[2] ?? kit.url).replace(/\/$/, "");
const out = join(root, "docs/images");
const SIZE = { width: 1500, height: 1000 };
const SETTLE_MS = 1500; // the scene walks people in and moves the camera; wait until it is still
mkdirSync(out, { recursive: true });

const iphone = devices["iPhone 13"];
const narrow = { ...iphone, viewport: { width: 320, height: 568 } };
async function tap(page, dial, times) {
  for (let i = 0; i < times; i++) await page.getByTestId(dial).getByRole("button").last().click();
}
const next = (page) => page.getByTestId("drill-bar").getByRole("button").first().click();
const settle = (page) => page.waitForTimeout(SETTLE_MS);

async function open(browser, context, path) {
  const ctx = await browser.newContext(context);
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: "networkidle" });
  if (path === "/") await page.locator("[data-ready]").first().waitFor({ state: "attached" });
  return { ctx, page };
}

async function startDrill(page) {
  await page.getByTestId("start-bar").getByRole("button").click();
  await page.getByTestId("drill-step").waitFor();
}

/** Lays one or more screenshots side by side on a 1500×1000 card, each in a thin device outline. */
async function compose(browser, file, shots, background) {
  const page = await browser.newPage({ viewport: SIZE });
  const imgs = shots
    .map((s) => `<img src="data:image/png;base64,${s.png.toString("base64")}" style="height:${s.height}px;border-radius:${s.radius}px;border:2px solid ${tokens.color.light.control};box-shadow:0 12px 32px rgb(14 59 46 / 0.18)">`)
    .join("");
  await page.setContent(`<body style="margin:0;width:${SIZE.width}px;height:${SIZE.height}px;display:flex;gap:56px;align-items:center;justify-content:center;background:${background}">${imgs}</body>`);
  await page.screenshot({ path: join(out, file) });
  await page.close();
}

const chrome = await chromium.launch();
const safari = await webkit.launch();
const written = [];

// 1. The first screen: the line, the scene and the three dials at zero.
{
  const { ctx, page } = await open(chrome, { viewport: SIZE }, "/");
  await settle(page);
  await page.screenshot({ path: join(out, "1-start.png") });
  written.push("1-start.png");
  await ctx.close();
}

// 2. Crowd turned all the way up: the hallway fills.
{
  const { ctx, page } = await open(chrome, { viewport: SIZE }, "/");
  await tap(page, "dial-crowd", 4);
  await settle(page);
  await page.getByTestId("scene").scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(out, "2-crowd.png") });
  written.push("2-crowd.png");
  await ctx.close();
}

// 3. Step 5 on an iPhone, with Next and Stop at the bottom.
{
  const { ctx, page } = await open(safari, iphone, "/");
  await startDrill(page);
  for (let i = 0; i < 4; i++) await next(page);
  await settle(page);
  const png = await page.screenshot();
  await compose(chrome, "3-step-phone.png", [{ png, height: 900, radius: 36 }], tokens.color.light.accentSoft);
  written.push("3-step-phone.png");
  await ctx.close();
}

// 4. The printed plan, filled in after a drill, as the browser lays it out for paper.
{
  const { ctx, page } = await open(chrome, { viewport: SIZE, deviceScaleFactor: 2 }, "/");
  await startDrill(page);
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: /plan/i }).first().click();
  await page.getByTestId("plan-form").waitFor();
  await page.getByTestId("plan-name").fill("Sam");
  for (const i of [0, 1, 7]) await page.getByTestId("plan-form").locator("input[type=checkbox]").nth(i).check();
  await page.getByTestId("plan-form").locator("input[type=radio]").nth(2).check();
  await page.getByTestId("plan-walk-with").fill("Jordan");
  await page.getByTestId("plan-practiced").check();
  await page.emulateMedia({ media: "print" });
  const png = await page.locator(".qd-print [data-testid=plan-sheet]").screenshot();
  await compose(chrome, "4-plan-print.png", [{ png, height: 760, radius: 4 }], tokens.color.light.accentSoft);
  written.push("4-plan-print.png");
  await ctx.close();
}

// 5. The teacher page: the setup, the link and its QR code.
{
  const { ctx, page } = await open(chrome, { viewport: SIZE }, "/teacher");
  await page.getByTestId("setup-alarm").selectOption("bell");
  await page.getByTestId("setup-meet-at").fill("The big oak by the gate");
  await page.getByTestId("setup-leader").fill("Ms. Rivera");
  await page.getByTestId("setup-minutes").selectOption("10");
  await page.getByTestId("qr").scrollIntoViewIfNeeded();
  await settle(page);
  await page.screenshot({ path: join(out, "5-teacher.png") });
  written.push("5-teacher.png");
  await ctx.close();
}

// 6. Three screens: an iPhone, a 320 px phone in Malay, and the Dim colors.
{
  const shots = [];
  for (const [context, cookie] of [[iphone, "en"], [narrow, "ms"], [{ ...iphone, colorScheme: "dark" }, "en"]]) {
    const ctx = await safari.newContext(context);
    await ctx.addCookies([{ name: "lang", value: cookie, url: base }]);
    const page = await ctx.newPage();
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.locator("[data-ready]").first().waitFor({ state: "attached" });
    await settle(page);
    shots.push({ png: await page.screenshot(), height: context === narrow ? 600 : 760, radius: 28 });
    await ctx.close();
  }
  await compose(chrome, "6-three-screens.png", shots, tokens.color.light.accentSoft);
  written.push("6-three-screens.png");
}

await chrome.close();
await safari.close();

const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const record = { site: base, tag: readFileSync(join(root, "deploy/CURRENT_TAG"), "utf8").trim(), commit: git("rev-parse", "HEAD"), at: new Date().toISOString(), images: written };
writeFileSync(join(out, "capture.json"), JSON.stringify(record, null, 2) + "\n");
console.log(`capture: ${written.length} pictures from ${base} (${record.tag})`);
