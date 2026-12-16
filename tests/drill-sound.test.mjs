// The sound as arithmetic: peaks, equal loudness, and a player that follows the state. The real audio graph is measured
// in Chromium and WebKit by tests/e2e/sound.spec.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { join } from "node:path";
import { createPlayer } from "../lib/drill/player.ts";
import { gain } from "../lib/drill/schedule.ts";
import { ALARMS, checkTone, murmur } from "../lib/drill/synth.ts";
import { loudnessDb } from "../scripts/loudness.mjs";
import { data, root, sound } from "./support/data.mjs";

const RATES = [44_100, 48_000];
const peak = (samples) => samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);

test("the loudness ruler reads a known sound right", () => {
  const rate = 48_000;
  const tone = (hz) => Float32Array.from({ length: rate }, (_, i) => Math.sin((2 * Math.PI * hz * i) / rate));
  assert.ok(Math.abs(loudnessDb(tone(1000), rate) - -3.01) < 0.05, "a full-scale 1 kHz sine is -3 dB(A)");
  assert.ok(Math.abs(loudnessDb(tone(100), rate) - (-3.01 - 19.1)) < 0.2, "100 Hz sounds 19 dB softer");
});

test("every loop peaks at exactly 1 and repeats without a click", () => {
  for (const rate of RATES) {
    for (const [id, make] of Object.entries({ ...ALARMS, "check-tone": checkTone, murmur })) {
      const samples = make(rate);
      assert.ok(Math.abs(peak(samples) - 1) < 1e-6, `${id} at ${rate} peaks at ${peak(samples)}`);
      let jump = 0;
      for (let i = 1; i < samples.length; i++) jump = Math.max(jump, Math.abs(samples[i] - samples[i - 1]));
      assert.ok(Math.abs(samples[0] - samples.at(-1)) <= jump, `${id} at ${rate} clicks where the loop joins`);
    }
  }
});

test("the trims in data/alarms.json make every sound equally loud, within 1 dB(A)", () => {
  const rate = 48_000;
  const levels = Object.entries(ALARMS).map(([id, make]) => loudnessDb(make(rate), rate) + data.alarms.sounds[id].trimDb);
  levels.push(loudnessDb(checkTone(rate), rate) + data.alarms.checkTone.trimDb);
  assert.ok(Math.max(...levels) - Math.min(...levels) <= 1, levels.join(", "));
});

test("the limit holds by arithmetic: trims and mix never add up to more than 1", () => {
  assert.equal(sound.caps[0], 0);
  for (let i = 1; i < sound.caps.length; i++) assert.ok(sound.caps[i] > sound.caps[i - 1] && sound.caps[i] < 1);
  for (const [id, trim] of [...Object.entries(sound.trims), ["check-tone", sound.checkToneTrim]]) {
    assert.ok(sound.mix.alarm * trim + sound.mix.murmur * Math.max(...sound.murmur) <= 1 + 1e-9, id);
  }
  assert.ok(Math.abs(sound.caps[4] / sound.caps[sound.checkToneLevel] - gain(30)) < 1e-9, "the top level is 30 dB above the check tone");
});

test("the voice is a small file", () => {
  assert.ok(statSync(join(root, "public", sound.files.voice)).size <= 80 * 1024);
});

/** An audio context that only records what it is told. */
function fakeAudio({ state = "running" } = {}) {
  const log = [];
  const param = (name) => ({
    setValueAtTime: (v, t) => log.push([name, "set", +v.toFixed(6), t]),
    linearRampToValueAtTime: (v, t) => log.push([name, "ramp", +v.toFixed(6), +t.toFixed(3)]),
  });
  let gains = 0;
  const ctx = {
    state, currentTime: 0, sampleRate: 8000, destination: {},
    createBuffer: (_, length) => ({ length, channel: new Float32Array(length), getChannelData() { return this.channel; } }),
    createGain: () => ({ gain: param(`gain${gains++}`), connect: (to) => to, disconnect: () => log.push(["cut"]) }),
    createBufferSource: () => ({ connect: (to) => to, start: () => log.push(["start"]), stop: (t) => log.push(["stop", t]) }),
    decodeAudioData: async () => ({ getChannelData: () => new Float32Array([0, 0.25, -0.5]) }),
    resume: async () => {}, close: async () => {},
  };
  return { ctx, log, count: (what) => log.filter((x) => x[0] === what).length };
}
const setup = (audio, extra = {}) => {
  const problems = [];
  const timers = [];
  const player = createPlayer({
    config: sound,
    createContext: () => audio.ctx,
    loadFile: async () => new ArrayBuffer(8),
    after: (_, fn) => { timers.push(fn); return () => timers.splice(timers.indexOf(fn), 1); },
    onProblem: () => problems.push(1),
    ...extra,
  });
  return { player, problems, timers };
};
const request = { sound: "long-horn", level: 3, crowd: 0, fadeIn: 2 };

test("the player: level 0 plays nothing, a level above 0 starts one chain at its cap", async () => {
  const audio = fakeAudio();
  const { player, problems } = setup(audio);
  player.unlock();
  await player.play({ ...request, level: 0 });
  assert.deepEqual(audio.log, []);
  await player.play({ ...request, crowd: 4 });
  assert.equal(audio.count("start"), 2, "the alarm and the hallway");
  assert.ok(audio.log.some((x) => x[1] === "set" && x[2] === +sound.caps[3].toFixed(6)));
  assert.deepEqual(problems, []);
});

test("the player: Stop before the sound is ready means it never starts, and turning down meanwhile is kept", async () => {
  const audio = fakeAudio();
  const { player } = setup(audio);
  player.unlock();
  const pending = player.play(request);
  player.stop();
  await pending;
  assert.equal(audio.count("start"), 0);

  const second = player.play(request);
  player.lowerTo(1);
  await second;
  assert.ok(audio.log.some((x) => x[1] === "set" && x[2] === +sound.caps[1].toFixed(6)));
  assert.ok(!audio.log.some((x) => x[1] === "set" && x[2] === +sound.caps[3].toFixed(6)), "the louder level was never used");
});

test("the player: a level can only go down", async () => {
  const audio = fakeAudio();
  const { player } = setup(audio);
  player.unlock();
  await player.play(request);
  const before = audio.log.length;
  player.lowerTo(4);
  player.lowerTo(3);
  assert.equal(audio.log.length, before);
  player.lowerTo(2);
  assert.ok(audio.log.length > before);
});

test("the player: a context that is not running is cut at once, so no late sound is left in it", async () => {
  const audio = fakeAudio();
  const { player } = setup(audio);
  player.unlock();
  await player.play(request);
  audio.ctx.state = "suspended";
  player.stop();
  assert.equal(audio.count("cut"), 1);
  assert.equal(audio.log.filter((x) => x[1] === "ramp" && x[2] === 0).length, 0);
});

test("the player: a fade that fell asleep with the page is dropped before the audio wakes up", async () => {
  const audio = fakeAudio();
  const { player } = setup(audio);
  player.unlock();
  await player.play(request);
  player.stop();
  assert.equal(audio.count("cut"), 0, "a running context fades");
  audio.ctx.state = "suspended";
  audio.ctx.resume = async () => audio.log.push(["resume"]);
  player.unlock();
  assert.deepEqual(audio.log.slice(-4).map((x) => x[0]).filter((x) => x === "cut" || x === "resume"), ["cut", "resume"]);
});

test("the player: no audio, a failed file or a blocked context is reported, never thrown", async () => {
  const none = setup(fakeAudio(), { createContext: () => { throw new Error("no audio"); } });
  none.player.unlock();
  await none.player.play(request);
  assert.ok(none.problems.length >= 1);

  let tries = 0;
  const audio = fakeAudio();
  const file = setup(audio, { loadFile: async () => { if (tries++ === 0) throw new Error("offline"); return new ArrayBuffer(8); } });
  file.player.unlock();
  await file.player.play({ ...request, sound: "voice" });
  assert.deepEqual([file.problems.length, audio.count("start")], [1, 0]);
  await file.player.play({ ...request, sound: "voice" });
  assert.equal(audio.count("start"), 1, "the next try downloads it again");

  const blocked = setup(fakeAudio({ state: "suspended" }));
  blocked.player.unlock();
  await blocked.player.play(request);
  blocked.timers.forEach((fn) => fn());
  assert.equal(blocked.problems.length, 1);
});
