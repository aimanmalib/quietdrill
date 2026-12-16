// Records the demo film's clips on the live site: a real browser presses the real buttons, at normal speed.
// Nothing is posed or drawn; the round pointer is added so a viewer can follow the presses.
//   node video/record.mjs <output-folder> [clip ...]        needs ffmpeg; the site comes from kit.config.json
// Writes <clip>.mp4 (30 frames a second), the printed plan and the phone as PNG, and record.json.
import { chromium, devices } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const { url } = JSON.parse(readFileSync(join(root, "kit.config.json"), "utf8"));
const { clips } = JSON.parse(readFileSync(join(root, "video/clips.json"), "utf8"));
const en = JSON.parse(readFileSync(join(root, "messages/en.json"), "utf8"));
const out = process.argv[2];
const only = process.argv.slice(3);
const VIEW = { width: 1280, height: 720 };
const SCALE = 2;
const FPS = 30;
const SETTLE_MS = 2500;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: [`--force-device-scale-factor=${SCALE}`, "--hide-scrollbars"] });

// The words a clip may use, and what each one presses.
const button = (page, name) => page.getByRole("button", { name, exact: true });
const arrow = (page, dial, way) => page.getByTestId(`dial-${dial}`).getByRole("button")[way === "up" ? "last" : "first"]();
const find = {
  start: (page) => page.getByTestId("start-bar").getByRole("button"),
  next: (page) => page.getByTestId("drill-bar").getByRole("button").first(),
  stop: (page) => button(page, en.drill.stop),
  checked: (page) => button(page, en.check.done),
  display: (page) => button(page, en.nav.display),
  alarm: (page) => page.getByTestId("setup-alarm"),
  "meet-at": (page) => page.getByTestId("setup-meet-at"),
  "plan-name": (page) => page.getByTestId("plan-name"),
  "walk-with": (page) => page.getByTestId("plan-walk-with"),
  qr: (page) => page.getByTestId("qr"),
  "dial:": (page, [dial]) => page.getByTestId(`dial-${dial}`).getByRole("slider"),
  "up:": (page, [dial]) => arrow(page, dial, "up"),
  "down:": (page, [dial]) => arrow(page, dial, "down"),
  "label:": (page, [text]) => page.getByRole("main").getByLabel(text, { exact: true }).first(),
  "panel:": (page, [text]) => page.getByTestId("display-panel").getByText(text, { exact: true }),
};
function target(page, what) {
  const at = what.indexOf(":");
  return at < 0 ? find[what](page) : find[what.slice(0, at + 1)](page, [what.slice(at + 1)]);
}

async function pointTo(page, locator, ms) {
  const box = await locator.boundingBox();
  const x = box.x + Math.min(box.width / 2, 140), y = box.y + box.height / 2;
  await page.evaluate(([x, y, ms]) => {
    let dot = document.getElementById("film-pointer");
    if (!dot) {
      dot = document.createElement("div");
      dot.id = "film-pointer";
      Object.assign(dot.style, { position: "fixed", left: "-15px", top: "-15px", width: "30px", height: "30px", borderRadius: "50%", zIndex: 9999,
        pointerEvents: "none", background: "rgb(14 59 46 / 0.28)", border: "3px solid #0E3B2E", boxSizing: "border-box", transform: "translate(1180px, 640px)" });
      document.body.append(dot);
      dot.getBoundingClientRect();
    }
    dot.style.transition = `transform ${ms}ms ease-in-out`;
    dot.style.transform = `translate(${x}px, ${y}px)`;
  }, [x, y, ms]);
}

async function act(page, [what, ...args]) {
  if (what === "press") return page.keyboard.press(args[0]);
  if (what === "type") return page.keyboard.type(args[0], { delay: 45 });
  // All at once, like a paste: typed letter by letter, the QR code would redraw on every key.
  if (what === "paste") return page.keyboard.insertText(args[0]);
  if (what === "scroll") return page.evaluate((y) => window.scrollTo({ top: y, behavior: "smooth" }), args[0]);
  const goal = target(page, args[0]);
  if (what === "point") return pointTo(page, goal, 350);
  if (what === "choose") return goal.selectOption(args[1]);
  if (what === "focus") return goal.focus();
  if (what === "click") {
    const box = await goal.boundingBox();
    await goal.click({ position: { x: Math.min(box.width / 2, 140), y: box.height / 2 } });
    return;
  }
  throw new Error(`unknown action ${what}`);
}

async function open(context, path) {
  const ctx = await browser.newContext({ locale: "en-US", ...context });
  const page = await ctx.newPage();
  await page.goto(path.startsWith("http") ? path : url + path, { waitUntil: "networkidle" });
  if (new URL(page.url()).pathname === "/") await page.locator("[data-ready]").first().waitFor({ state: "attached" });
  return { ctx, page };
}

const record = { site: url, at: new Date().toISOString(), version: null, clips: {} };

async function film(name, clip) {
  const { ctx, page } = await open({ viewport: VIEW, deviceScaleFactor: SCALE }, clip.path);
  for (const step of clip.before ?? []) await act(page, step);
  await page.waitForTimeout(SETTLE_MS);
  const dir = mkdtempSync(join(tmpdir(), "film-"));
  try {
    const cdp = await ctx.newCDPSession(page);
    const frames = [];
    let rolling = true;
    cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
      cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
      if (!rolling) return;
      const file = join(dir, `${String(frames.length).padStart(5, "0")}.jpg`);
      writeFileSync(file, Buffer.from(data, "base64"));
      frames.push({ file, at: metadata.timestamp });
    });
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: VIEW.width * SCALE, maxHeight: VIEW.height * SCALE, everyNthFrame: 1 });
    await page.waitForTimeout(400);
    const zero = Date.now() / 1000;
    const late = [];
    for (const [at, ...step] of clip.actions) {
      const wait = (zero + at) * 1000 - Date.now();
      if (wait > 0) await page.waitForTimeout(wait);
      await act(page, step);
      late.push(+(Date.now() / 1000 - zero - at).toFixed(2));
    }
    await page.waitForTimeout(Math.max(0, (zero + clip.seconds) * 1000 - Date.now()));
    rolling = false;
    await cdp.send("Page.stopScreencast");
    // The last frame before zero is what the clip opens on.
    const first = Math.max(0, frames.findLastIndex((f) => f.at <= zero));
    const used = frames.slice(first).filter((f) => f.at < zero + clip.seconds);
    const lines = used.map((f, i) => `file '${f.file}'\nduration ${((used[i + 1]?.at ?? zero + clip.seconds) - Math.max(f.at, zero)).toFixed(4)}`);
    writeFileSync(join(dir, "list.txt"), `${lines.join("\n")}\nfile '${used.at(-1).file}'\n`);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"), "-vf", `fps=${FPS},format=yuv420p`, "-t", String(clip.seconds),
      "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-g", String(FPS), "-movflags", "+faststart", "-an", join(out, `${name}.mp4`)], { stdio: "inherit" });
    record.clips[name] = { frames: used.length, seconds: clip.seconds, mostLate: Math.max(0, ...late) };
    console.log(name, JSON.stringify(record.clips[name]));
  } finally {
    rmSync(dir, { recursive: true, force: true });
    await ctx.close();
  }
}

/** The printed plan, as the browser lays it out for paper, and where the two lines the film points at are on it. */
async function sheet({ path, before }) {
  const { ctx, page } = await open({ viewport: VIEW, deviceScaleFactor: 3 }, path);
  for (const step of before) await act(page, step);
  await page.emulateMedia({ media: "print" });
  const paper = page.locator(".qd-print [data-testid=plan-sheet]");
  await paper.screenshot({ path: join(out, "sheet.png") });
  const whole = await paper.boundingBox();
  const lines = {};
  for (const [key, text] of [["walk", en.plan.before["walk-route"]], ["go", en.plan.footer]]) {
    const box = await paper.getByText(text, { exact: true }).last().boundingBox();
    lines[key] = { x: (box.x - whole.x) / whole.width, y: (box.y - whole.y) / whole.height, width: box.width / whole.width, height: box.height / whole.height };
  }
  record.sheet = { width: whole.width, height: whole.height, lines };
  await ctx.close();
}

/** A student's phone that opened the teacher's link made in the teacher clip's own fields. */
async function phone({ before }) {
  const teacher = await open({ viewport: VIEW }, "/teacher");
  for (const step of before) await act(teacher.page, step);
  await teacher.page.waitForTimeout(500);
  const link = await teacher.page.locator("textarea[readonly]").inputValue();
  await teacher.ctx.close();
  const { ctx, page } = await open({ ...devices["iPhone 13"], defaultBrowserType: undefined, deviceScaleFactor: 3, viewport: { width: 390, height: 960 } }, link);
  await page.waitForTimeout(SETTLE_MS);
  await page.screenshot({ path: join(out, "phone.png") });
  record.phone = { dials: await page.getByRole("slider").evaluateAll((all) => all.map((s) => s.value)) };
  await ctx.close();
}

const wanted = (name) => only.length === 0 || only.includes(name);
for (const [name, clip] of Object.entries(clips.film)) if (wanted(name)) await film(name, clip);
if (wanted("sheet")) await sheet(clips.sheet);
if (wanted("phone")) await phone(clips.phone);
await browser.close();
record.version = process.env.SITE_VERSION ?? null;
writeFileSync(join(out, "record.json"), `${JSON.stringify(record, null, 2)}\n`);
