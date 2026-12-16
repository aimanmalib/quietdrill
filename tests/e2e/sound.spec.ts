// H3: the sound limit, measured on the real audio graph in this browser (an OfflineAudioContext renders it to numbers).
import { expect, test, type Page } from "@playwright/test";
import { openEngine, type Engine } from "../support/engine-in-page";
import { record, watch } from "./helpers";

declare global {
  interface Window { engine: Engine }
}
const TOP = 4;
const SPREAD_MAX_DB = 1;
const PRESS_AT = [0.1, 0.5, 1.0, 1.9];
const ROUNDING = 1 + 1e-5; // 32-bit samples
const db = (x: number) => 20 * Math.log10(x);

const measureStops = (page: Page) =>
  page.evaluate(async (times) => {
    const { render, peak, config } = window.engine;
    const out = [];
    for (const at of times) {
      // The long horn never pauses, so its envelope shows everything. A slow fade-in is the hard case.
      const base = { sound: "long-horn", level: 4, crowd: 4, fadeIn: 2, seconds: 5 };
      const stop = await render({ ...base, presses: [[at, "stop"]] });
      const twice = await render({ ...base, presses: [[at, "stop"], [at + 0.05, "stop"]] });
      const down = await render({ ...base, presses: [[at, 2]] });
      const downTwice = await render({ ...base, presses: [[at, 3], [at + 0.05, 2]] });
      out.push({
        at,
        before: peak(stop, 0, at),
        afterStop: peak(stop, at + config.settle),
        afterSecondStop: peak(twice, at + config.settle),
        afterDown: peak(down, at + config.settle) / config.caps[2],
        afterSecondDown: peak(downTwice, at + 0.05 + config.settle) / config.caps[2],
        endsAtNewLevel: peak(downTwice, 3) / config.caps[2],
      });
    }
    return out;
  }, PRESS_AT);

test("no sound goes above its limit, level 0 is exactly zero, and every alarm is equally loud", async ({ page, browserName }) => {
  const log = watch(page);
  await openEngine(page);
  const rows = await page.evaluate(async (top) => {
    const { render, peak, loudnessDb, config, rate } = window.engine;
    const out = [];
    for (const sound of [...Object.keys(config.trims), "check-tone"]) {
      for (let level = 0; level <= top; level++) {
        const alone = await render({ sound, level, seconds: 8 });
        const full = await render({ sound, level, crowd: 4, seconds: 8 });
        out.push({ sound, level, cap: config.caps[level], peak: Math.max(peak(alone), peak(full)), loud: level ? loudnessDb(alone.subarray(rate / 10), rate) : null });
      }
    }
    return out;
  }, TOP);
  const alarms = rows.filter((r) => r.sound !== "check-tone");
  expect(new Set(alarms.map((r) => r.sound)).size).toBe(5);
  const spreads = [];
  for (let level = 0; level <= TOP; level++) {
    const at = rows.filter((r) => r.level === level);
    if (level === 0) {
      for (const r of at) expect(r.peak, `${r.sound} at level 0`).toBe(0);
      continue;
    }
    for (const r of at) {
      expect(r.peak, `${r.sound} at level ${level}`).toBeLessThanOrEqual(r.cap * ROUNDING);
      expect(r.peak, `${r.sound} at level ${level} is heard`).toBeGreaterThan(r.cap / 10);
    }
    const loud = at.map((r) => r.loud!);
    spreads.push(Math.max(...loud) - Math.min(...loud));
  }
  for (const spread of spreads) expect(spread).toBeLessThanOrEqual(SPREAD_MAX_DB);
  // The baseline: the same alarms at the same level without their trims.
  const untrimmed = await page.evaluate(async (top) => {
    const { render, loudnessDb, config, rate } = window.engine;
    const loud = [];
    for (const sound of Object.keys(config.trims)) loud.push(loudnessDb((await render({ sound, level: top, trim: 1, seconds: 8 })).subarray(rate / 10), rate));
    return Math.max(...loud) - Math.min(...loud);
  }, TOP);
  expect(untrimmed, "the trims do something").toBeGreaterThan(Math.max(...spreads));
  const headroom = Math.min(...rows.filter((r) => r.level).map((r) => db(r.cap / r.peak)));
  record("H3", { browser: browserName, version: page.context().browser()!.version(), sounds: 5, levels: 5, overLimit: rows.filter((r) => r.peak > r.cap * ROUNDING).length, peakAtLevel0: Math.max(...rows.filter((r) => r.level === 0).map((r) => r.peak)), smallestHeadroomDb: +headroom.toFixed(2), spreadDbA: +Math.max(...spreads).toFixed(2), spreadWithoutTrimsDbA: +untrimmed.toFixed(2) });
  log.expectClean();
});

test("Stop is silence within 150 ms, and turning down arrives and stays down, even during the fade-in", async ({ page, browserName }) => {
  await openEngine(page);
  const rows = await measureStops(page);
  for (const r of rows) {
    expect(r.before, `audible before ${r.at} s`).toBeGreaterThan(0);
    expect(r.afterStop, `Stop at ${r.at} s`).toBe(0);
    expect(r.afterSecondStop, `Stop twice at ${r.at} s`).toBe(0);
    expect(r.afterDown, `turn down at ${r.at} s`).toBeLessThanOrEqual(ROUNDING);
    expect(r.afterSecondDown, `turn down twice at ${r.at} s`).toBeLessThanOrEqual(ROUNDING);
    expect(r.endsAtNewLevel, "still audible at the new level").toBeGreaterThan(0.5);
  }
  record("H3", { browser: browserName, pressedAtS: PRESS_AT, afterStop: Math.max(...rows.map((r) => r.afterStop)), soundCameBack: rows.filter((r) => r.afterStop > 0).length, of: rows.length, withinMs: 150 });
});

test("the measurement notices a broken player: with one gain for fade and stop, the sound comes back", async ({ page, browserName }) => {
  await openEngine(page, {
    file: "lib/drill/player.ts",
    edit: (code) => code.replace("halt.gain.setValueAtTime(1, now);", "fade.gain.setValueAtTime(1, now);").replace("halt.gain.linearRampToValueAtTime(0, now", "fade.gain.linearRampToValueAtTime(0, now").replace("source.stop(now + config.settle)", "void source"),
  });
  const rows = await measureStops(page);
  const back = rows.filter((r) => r.afterStop > 0);
  expect(back.length).toBeGreaterThan(0);
  record("H3", { browser: browserName, oneGain: { soundCameBack: back.length, of: rows.length, loudestDbfs: +db(Math.max(...rows.map((r) => r.afterStop))).toFixed(1) } });
});
