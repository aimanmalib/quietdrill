// H2: nothing goes above what the student set, and nothing goes up after Start.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import * as machine from "../lib/drill/machine.ts";
import { check, COVERAGE, randomOnly } from "./support/drill-property.mjs";
import { root, rules } from "./support/data.mjs";

const SEED = 20261216;
const RUNS = 10_000;
const MIN_COVERAGE = 300;
const { initialState, loudness, reduce } = machine;
const run = (state, ...events) => events.reduce((s, e) => reduce(s, { now: 0, random: 0.5, ...(typeof e === "string" ? { type: e } : e) }, rules), state);
const dial = (name, level) => ({ type: "SET", dial: name, level });

test("10,000 generated sequences break none of the eight rules", (t) => {
  const { broken, coverage, played, crashed } = check(machine, rules, { runs: RUNS, seed: SEED });
  t.diagnostic(`H2 ${JSON.stringify({ seed: SEED, sequences: played, violations: Object.values(broken).reduce((a, b) => a + b, 0), coverage })}`);
  assert.equal(crashed, null);
  assert.equal(played, RUNS);
  assert.deepEqual(broken, {});
  for (const name of COVERAGE) assert.ok(coverage[name] >= MIN_COVERAGE, `only ${coverage[name]} sequences reached: ${name}`);
});

// Each mutant breaks one rule on purpose. If the property above stayed green on one of them, it would prove nothing.
// [rule, file, code, broken code]
const MUTANTS = [
  ["1 turn down raises the sound", "machine.ts", "Math.max(0, level - 1)", "Math.min(4, level + 1)"],
  ["2 a dial can go up after the drill", "machine.ts", '(phase === "after" && event.level < from)', 'phase === "after"'],
  ["2 a dial can go up during the drill", "machine.ts", 'const allowed = phase === "ready" ||', 'const allowed = phase === "ready" || phase === "running" ||'],
  ["3 the timer fires 2 s early", "machine.ts", "event.now >= state.alarmAt!", "event.now >= state.alarmAt! - 2"],
  ["3 the start is outside the window", "schedule.ts", "random * (to - from)", "random * (to - from) * 1.2"],
  ["3 the window moves by the pause, not by the alarm", "schedule.ts", "const shift = next - alarmAt;", "const shift = now - pausedAt;"],
  ["4 Stop does nothing while waiting", "machine.ts", "if (!isActive(state)) return state;", 'if (!isActive(state) || phase === "waiting") return state;'],
  ["4 the alarm can start after Stop", "machine.ts", 'return phase === "waiting" ? { ...state, phase: "running"', 'return phase === "waiting" || phase === "stopped" ? { ...state, phase: "running"'],
  ["5 Too much keeps the dials", "machine.ts", 'event.feel === "much" ? ZERO : state.dials', "state.dials"],
  ["6 step 6 is not lower", "machine.ts", 'if (effect === "lower")', "if (false)"],
  ["6 step 6 gets lower every time", "machine.ts", "Math.min(sound, Math.max(1, state.lastRun!.sound - 1))", "Math.max(0, sound - 1)"],
  ["6 step 7 still has sound", "machine.ts", 'if (effect === "off") sound = 0;', ""],
  ["6 Back brings the sound back", "machine.ts", "{ ...state, step: state.step - 1 }", "{ ...state, step: state.step - 1, live: state.lastRun! }"],
  ["7 the alarm keeps sounding while paused", "machine.ts", 'state.phase === "running" ? state.live.sound : 0', '["running", "paused"].includes(state.phase) ? state.live.sound : 0'],
  ["7 no quiet seconds after Carry on", "schedule.ts", "Math.max(alarmAt + (now - pausedAt), now + min)", "alarmAt + (now - pausedAt)"],
  ["8 turn down leaves the dial high", "machine.ts", "live: { ...state.live, sound }, dials: { ...state.dials, sound } };", "live: { ...state.live, sound } };"],
  ["8 turn down at zero changes the dial", "machine.ts", 'if (phase !== "running" || state.live.sound === 0) return state;', 'if (phase !== "running") return state;'],
];

test("every rule has a mutant, and the property catches all of them", async (t) => {
  assert.deepEqual([...new Set(MUTANTS.map(([name]) => name[0]))], ["1", "2", "3", "4", "5", "6", "7", "8"]);
  const dir = mkdtempSync(join(tmpdir(), "quietdrill-mutants-"));
  try {
    const missed = [], missedByRandom = [];
    for (const [i, [name, file, code, change]] of MUTANTS.entries()) {
      const copy = join(dir, String(i));
      cpSync(join(root, "lib", "drill"), copy, { recursive: true });
      const source = readFileSync(join(copy, file), "utf8");
      assert.equal(source.split(code).length, 2, `mutant "${name}": its code appears exactly once`);
      writeFileSync(join(copy, file), source.replace(code, () => change));
      const mutant = await import(pathToFileURL(join(copy, "machine.ts")).href);
      const { broken, played } = check(mutant, rules, { runs: RUNS, seed: SEED, stopAtFirst: true });
      const random = check(mutant, rules, { runs: RUNS, seed: SEED, stopAtFirst: true, from: randomOnly });
      if (Object.keys(random.broken).length === 0) missedByRandom.push(name);
      if (Object.keys(broken).length === 0) missed.push(name);
      else t.diagnostic(`caught after ${played}: ${name} -> ${Object.keys(broken).join("; ")}`);
    }
    const reached = check(machine, rules, { runs: RUNS, seed: SEED, from: randomOnly }).coverage["step 6 with sound"];
    t.diagnostic(`H2 ${JSON.stringify({ mutants: MUTANTS.length, caught: MUTANTS.length - missed.length, caughtByRandomPresses: MUTANTS.length - missedByRandom.length, missedByRandom, randomReachedStep6WithSound: reached })}`);
    assert.deepEqual(missed, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a whole drill at zero: one press starts it, eight steps, no sound", () => {
  let s = run(initialState(), "START");
  assert.deepEqual([s.phase, s.step, loudness(s)], ["running", 1, 0]);
  for (let step = 2; step <= rules.steps.length; step++) {
    s = run(s, "NEXT");
    assert.equal(s.step, step);
  }
  assert.equal(rules.steps.length, 8);
  assert.equal(run(s, "NEXT").phase, "after");
});

test("the volume check comes once, before the first drill with sound", () => {
  const loud = run(initialState(), dial("sound", 4), "START");
  assert.equal(loud.phase, "check");
  assert.equal(run(loud, "HIDE"), loud, "hiding the page changes nothing in the check");
  assert.deepEqual([run(loud, "SKIP_SOUND").dials.sound, run(loud, "SKIP_SOUND").checked], [0, false]);
  const again = run(loud, "CHECKED", "STOP", "HOME");
  assert.equal(run(again, "START").phase, "running");
  assert.equal(run(again, "RECHECK", "START").phase, "check");
});

test("the sound over a full drill at the top level: 4 until outside, 3 there, then off", () => {
  let s = run(initialState(), dial("sound", 4), "START", "CHECKED");
  const heard = [loudness(s)];
  for (let i = 0; i < 7; i++) heard.push(loudness((s = run(s, "NEXT"))));
  assert.deepEqual(heard, [4, 4, 4, 4, 4, 3, 0, 0]);
});

test("Carry on keeps the time that was left, with at least three seconds", () => {
  const waiting = run(initialState(), dial("surprise", 1), { type: "START", now: 100 });
  assert.deepEqual([waiting.alarmAt, waiting.window], [110, [110, 110]]);
  const early = run(waiting, { type: "HIDE", now: 104 }, { type: "RESUME", now: 200 });
  assert.deepEqual([early.alarmAt, early.window], [206, [206, 206]]);
  const late = run(waiting, { type: "HIDE", now: 109 }, { type: "RESUME", now: 200 });
  assert.deepEqual([late.alarmAt, late.window], [203, [203, 203]]);
});
