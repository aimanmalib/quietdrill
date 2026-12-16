// The session: clock, page visibility, wake lock and player, all faked. Time only moves when a test moves it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createSession } from "../lib/drill/session.ts";
import { rules, sound } from "./support/data.mjs";

function world({ random = 0.5, refuseWake = false } = {}) {
  let now = 0;
  let hidden = false;
  let timers = [];
  let onChange = () => {};
  const calls = [];
  const player = Object.fromEntries(["unlock", "prepare", "play", "playCheckTone", "lowerTo", "stop"].map((name) => [name, (arg) => void calls.push(arg === undefined ? name : [name, arg])]));
  const wake = { held: 0, lose: () => {} };
  let alarm = "bell";
  const session = createSession({
    rules, sound, player,
    alarm: () => alarm,
    now: () => now,
    random: () => random,
    after: (seconds, fn) => {
      const timer = { at: now + seconds, fn };
      timers.push(timer);
      return () => { timers = timers.filter((x) => x !== timer); };
    },
    page: { hidden: () => hidden, onChange: (fn) => ((onChange = fn), () => (onChange = () => {})) },
    keepAwake: async (onLost) => {
      if (refuseWake) throw new Error("refused");
      wake.held++;
      wake.lose = onLost;
      return () => wake.held--;
    },
  });
  return {
    session, calls, wake,
    names: () => calls.map((c) => (Array.isArray(c) ? c[0] : c)),
    played: () => calls.filter((c) => c[0] === "play").map((c) => c[1]),
    phase: () => session.getSnapshot().state.phase,
    choose: (id) => (alarm = id),
    timers: () => timers.length,
    async pass(seconds) {
      const end = now + seconds;
      for (;;) {
        const due = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!due) break;
        now = due.at;
        timers = timers.filter((x) => x !== due);
        due.fn();
      }
      now = end;
      await Promise.resolve();
    },
    async show(visible) { hidden = !visible; onChange(); await Promise.resolve(); },
    press: async (...types) => { for (const type of types) session.send({ type }); await Promise.resolve(); await Promise.resolve(); },
    set: (dial, level) => session.send({ type: "SET", dial, level }),
  };
}

test("a silent drill never touches the player", async () => {
  const w = world();
  await w.press("START", ...Array(8).fill("NEXT"));
  assert.equal(w.phase(), "after");
  assert.deepEqual(w.calls, []);
});

test("the alarm starts when its time comes, at the chosen level, and the click already unlocked the sound", async () => {
  const w = world({ random: 0.5 });
  w.set("sound", 2); w.set("surprise", 2); w.set("crowd", 3);
  await w.press("START", "CHECKED");
  assert.deepEqual(w.names(), ["unlock", "prepare"]);
  w.choose("voice"); // changing the choice during a drill changes nothing
  await w.pass(16.4);
  assert.equal(w.phase(), "waiting");
  await w.pass(0.2);
  assert.equal(w.phase(), "running");
  assert.deepEqual(w.played(), [{ sound: "bell", level: 2, crowd: 3, fadeIn: sound.fadeIn[2] }]);
});

test("Stop while waiting cancels the timer", async () => {
  const w = world();
  w.set("sound", 4); w.set("surprise", 4);
  await w.press("START", "CHECKED", "STOP");
  assert.equal(w.timers(), 0);
  await w.pass(1000);
  assert.equal(w.phase(), "stopped");
  assert.deepEqual(w.played(), []);
});

test("hiding the page silences the alarm; Carry on brings it back with a slow fade", async () => {
  const w = world();
  w.set("sound", 3); w.set("surprise", 4);
  await w.press("START", "CHECKED", "START_NOW");
  assert.equal(w.played()[0].fadeIn, sound.fadeIn[4]);
  await w.show(false);
  assert.equal(w.phase(), "paused");
  assert.equal(w.names().at(-1), "stop");
  await w.show(true);
  assert.equal(w.phase(), "paused", "coming back does not start anything by itself");
  await w.press("RESUME");
  assert.equal(w.played()[1].fadeIn, sound.resumeFadeIn);
});

test("a pause while waiting moves the alarm, and it still fades in slowly", async () => {
  const w = world({ random: 0 });
  w.set("sound", 1); w.set("surprise", 4);
  await w.press("START", "CHECKED");
  await w.pass(4);
  await w.show(false);
  await w.pass(600);
  assert.equal(w.phase(), "paused");
  await w.show(true);
  await w.press("RESUME");
  await w.pass(2.9);
  assert.equal(w.phase(), "waiting");
  await w.pass(0.2);
  assert.equal(w.phase(), "running");
  assert.equal(w.played()[0].fadeIn, sound.resumeFadeIn);
});

test("turning down, going outside and the roll call lower the sound and never raise it", async () => {
  const w = world();
  w.set("sound", 4);
  await w.press("START", "CHECKED", "NEXT", "NEXT", "NEXT", "NEXT", "NEXT", "QUIETER", "BACK", "NEXT", "NEXT");
  assert.deepEqual(w.calls.filter((c) => c[0] === "lowerTo").map((c) => c[1]), [3, 2]);
  assert.equal(w.names().at(-1), "stop");
  assert.equal(w.played().length, 1);
});

test("the soft tone plays only in the volume check and stops when the check ends or the page is hidden", async () => {
  const w = world();
  w.session.playTone();
  assert.deepEqual(w.calls, []);
  w.set("sound", 1); w.set("surprise", 1);
  await w.press("START");
  w.session.playTone();
  assert.deepEqual([w.session.getSnapshot().tone, w.names()], [true, ["unlock", "playCheckTone"]]);
  await w.show(false);
  assert.deepEqual([w.session.getSnapshot().tone, w.names().at(-1), w.phase()], [false, "stop", "check"]);
  await w.show(true);
  w.session.playTone();
  await w.press("CHECKED");
  assert.equal(w.session.getSnapshot().tone, false);
  assert.ok(w.names().lastIndexOf("stop") > w.names().lastIndexOf("playCheckTone"));
});

test("the screen stays on during a drill, is let go after it, and a refusal is only reported", async () => {
  const w = world();
  await w.press("START");
  assert.deepEqual([w.wake.held, w.session.getSnapshot().awake], [1, true]);
  await w.show(false);
  w.wake.lose();
  assert.equal(w.session.getSnapshot().awake, false);
  await w.show(true);
  await w.press("RESUME");
  assert.equal(w.session.getSnapshot().awake, true);
  await w.press("STOP");
  assert.equal(w.session.getSnapshot().awake, false);

  const refused = world({ refuseWake: true });
  await refused.press("START");
  assert.deepEqual([refused.phase(), refused.session.getSnapshot().awake], ["running", false]);
});

test("leaving the page stops the sound and the timer", async () => {
  const w = world();
  w.set("sound", 2); w.set("surprise", 1);
  await w.press("START", "CHECKED");
  w.session.dispose();
  assert.deepEqual([w.timers(), w.names().at(-1), w.wake.held], [0, "stop", 0]);
});
