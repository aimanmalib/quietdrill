// The promises of the drill, checked over thousands of generated button sequences (fast-check).
// Half of the sequences are fully random. The other half begin with a whole scripted drill, with pauses, steps back,
// "Turn the sound down" and Stop mixed in: random presses alone never reach step 6 with the sound still on.
import fc from "fast-check";

const DIALS = ["sound", "surprise", "crowd"];
const of = (type) => fc.constant({ type });
const set = (dial) => fc.integer({ min: 0, max: 4 }).map((level) => ({ type: "SET", dial, level }));
const feel = fc.constantFrom("okay", "bit", "much").map((f) => ({ type: "FEEL", feel: f }));
const anyEvent = fc.oneof(
  { weight: 5, arbitrary: fc.constantFrom(...DIALS).chain(set) },
  { weight: 4, arbitrary: of("START") },
  { weight: 2, arbitrary: of("CHECKED") },
  { weight: 2, arbitrary: of("HOME") },
  { weight: 3, arbitrary: of("TICK") },
  { weight: 6, arbitrary: of("NEXT") },
  { weight: 2, arbitrary: of("BACK") },
  { weight: 2, arbitrary: of("RESUME") },
  ...["SKIP_SOUND", "RECHECK", "START_NOW", "QUIETER", "HIDE", "STOP"].map((t) => ({ weight: 1, arbitrary: of(t) })),
  { weight: 1, arbitrary: feel },
);
const list = (...types) => types.map((type) => ({ type }));
const stepWithExtras = fc.oneof(
  { weight: 57, arbitrary: fc.constant(list("NEXT")) },
  { weight: 20, arbitrary: fc.constant(list("NEXT", "BACK", "NEXT")) },
  { weight: 10, arbitrary: fc.constant(list("NEXT", "HIDE", "RESUME")) },
  { weight: 10, arbitrary: fc.constant(list("NEXT", "QUIETER")) },
  { weight: 3, arbitrary: fc.constant(list("NEXT", "STOP")) },
);
const scripted = fc
  .tuple(
    fc.tuple(...DIALS.map(set)),
    fc.constantFrom("CHECKED", "CHECKED", "SKIP_SOUND"),
    fc.boolean(),
    fc.constantFrom("START_NOW", "TICK"),
    fc.array(stepWithExtras, { minLength: 8, maxLength: 8 }),
    feel,
    fc.array(fc.constantFrom(...DIALS).chain(set), { maxLength: 2 }), // tries to move a dial on the last screen
    fc.array(anyEvent, { minLength: 1, maxLength: 20 }),
  )
  .map(([dials, check, pause, begin, steps, how, sets, tail]) => [
    ...dials, ...list("START", check), ...(pause ? list("HIDE", "RESUME") : []), ...list(begin, "START_NOW"),
    ...steps.flat(), how, ...sets, ...list("HOME", "START", "CHECKED", "START_NOW"), ...tail,
  ]);
const random = fc.array(anyEvent, { minLength: 1, maxLength: 10 });
const timing = fc.record({ wait: fc.constantFrom(0.1, 0.5, 1, 3, 10, 40, 200), chance: fc.double({ min: 0, max: 1, noNaN: true }) });

/** One sequence: events, plus how long each one waits and its random number. */
const timed = (events) => events
  .chain((events) => fc.tuple(fc.constant(events), fc.array(timing, { minLength: events.length, maxLength: events.length })))
  .map(([events, times]) => events.map((event, i) => ({ ...event, ...times[i] })));

export const sequence = timed(fc.oneof(scripted, random));
/** The baseline: only random presses, as many as a long scripted sequence has. It shows what the script adds. */
export const randomOnly = timed(fc.array(anyEvent, { minLength: 1, maxLength: 40, size: "max" }));

export const COVERAGE = ["step 6 with sound", "step 6 twice", "Carry on while waiting", "second drill"];
const FLOAT = 1e-6;

/** Plays one sequence. Returns the broken rules (empty when all hold) and which situations it reached. */
export function play(machine, rules, events) {
  const { initialState, reduce, loudness } = machine;
  const broken = new Set();
  const reached = new Set();
  const must = (ok, rule) => ok || broken.add(rule);
  const active = (s) => ["waiting", "running", "paused"].includes(s.phase);
  let s = initialState();
  let now = 0, resumedAt = null, drills = 0, sixes = 0;
  for (const { wait, chance, ...event } of events) {
    now += wait;
    const t = reduce(s, { ...event, now, random: chance }, rules);
    const loudBefore = loudness(s), loud = loudness(t);
    const begins = !active(s) && active(t);
    if (begins) { resumedAt = null; drills++; sixes = 0; }
    if (drills > 1) reached.add("second drill");
    const entersSix = event.type === "NEXT" && s.phase === "running" && s.step === 5 && t.step === 6;
    if (entersSix && loudBefore > 0) {
      reached.add("step 6 with sound");
      if (++sixes > 1) reached.add("step 6 twice");
    }
    if (s.phase === "paused" && t.phase === "waiting") { resumedAt = now; reached.add("Carry on while waiting"); }

    if (active(t)) must(DIALS.every((d) => t.live[d] <= t.lastRun[d]), "1 nothing goes above the dials at Start");
    if (active(t) && !begins) must(DIALS.every((d) => t.live[d] <= s.live[d]), "1 nothing goes up during a drill");
    if (DIALS.some((d) => t.dials[d] > s.dials[d])) must(event.type === "SET" && s.phase === "ready", "2 a dial goes up only on the first screen");
    if (t.phase === "running" && s.phase !== "running" && s.phase !== "paused") {
      const direct = ["START", "CHECKED", "SKIP_SOUND"].includes(event.type) && t.dials.surprise === 0;
      const timer = event.type === "TICK" && now >= s.alarmAt;
      must(direct || event.type === "START_NOW" || timer, "3 the alarm starts only when asked or when its time comes");
      if (event.type === "TICK" && resumedAt !== null) must(now >= resumedAt + 3 - FLOAT, "7 three quiet seconds after Carry on");
    }
    if (t.phase === "waiting") must(t.alarmAt >= t.window[0] - FLOAT && t.alarmAt <= t.window[1] + FLOAT, "3 the alarm time is inside the window on screen");
    if (event.type === "STOP" && active(s)) must(t.phase === "stopped" && loud === 0 && t.alarmAt === null, "4 Stop ends everything");
    if (["stopped", "ready", "after", "check"].includes(s.phase) && t.phase === "running") must(["START", "CHECKED", "SKIP_SOUND"].includes(event.type), "4 no alarm without a new Start");
    if (event.type === "FEEL" && event.feel === "much" && s.phase === "after") must(DIALS.every((d) => t.dials[d] === 0), "5 Too much clears all dials");
    if (entersSix) must(loud <= Math.max(1, t.lastRun.sound - 1) && (loudBefore === 0 || loud > 0), "6 step 6 is one level lower and not silent");
    if (t.phase === "running" && t.step >= 7) must(loud === 0, "6 steps 7 and 8 are silent");
    if (event.type === "BACK") must(loud <= loudBefore, "6 Back never brings sound back");
    if (t.phase === "paused") must(loud === 0, "7 paused is silent");
    if (event.type === "QUIETER" && s.phase === "running") {
      must(t.dials.sound <= s.dials.sound && (loudBefore === 0 ? t === s : loud === loudBefore - 1 && t.dials.sound <= loud), "8 Turn the sound down lowers the dial too");
    }
    s = t;
  }
  return { broken: [...broken], reached: [...reached] };
}

/** Runs the property. Returns counts instead of throwing, so mutants can be measured the same way. */
export function check(machine, rules, { runs, seed, stopAtFirst = false, from = sequence }) {
  const broken = {};
  const coverage = Object.fromEntries(COVERAGE.map((name) => [name, 0]));
  let played = 0;
  const result = fc.check(
    fc.property(from, (events) => {
      const outcome = play(machine, rules, events);
      played++;
      for (const name of outcome.reached) coverage[name]++;
      for (const name of outcome.broken) broken[name] = (broken[name] ?? 0) + 1;
      return !stopAtFirst || outcome.broken.length === 0;
    }),
    { numRuns: runs, seed, endOnFailure: true },
  );
  return { broken, coverage, played, crashed: result.errorInstance && !stopAtFirst ? String(result.errorInstance) : null };
}
