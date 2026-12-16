// The data files hold the values that may change. These tests check their shape and the promises the page makes about them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { soundFor } from "../lib/drill/schedule.ts";
import { emptyPlan, planSections, planText } from "../lib/drill/plan.ts";
import { data, json, root, rules, sound } from "./support/data.mjs";

test("the engine folder stays free of React, Next and the page", () => {
  for (const file of readdirSync(join(root, "lib/drill"))) {
    const code = readFileSync(join(root, "lib/drill", file), "utf8").replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
    for (const [, from] of code.matchAll(/from\s+"([^"]+)"/g)) assert.match(from, /^\.\/[a-z]+\.ts$/, `${file} imports ${from}`);
    assert.doesNotMatch(code, /\b(?:window|document|navigator|localStorage|sessionStorage|fetch)\s*[.(]/, file);
  }
});

test("three dials with five levels, all zero at level 0", () => {
  assert.deepEqual(data.dials.dials.map((d) => d.id), ["sound", "surprise", "crowd"]);
  for (const dial of data.dials.dials) {
    assert.equal(dial.levels.length, 5, dial.id);
    assert.equal(new Set(dial.levels.map((l) => l.id)).size, 5);
  }
  const [loud, surprise, crowd] = data.dials.dials;
  assert.equal(loud.levels[0].capDb, null);
  assert.deepEqual(surprise.levels[0].windowS, [0, 0]);
  assert.deepEqual([crowd.levels[0].people, crowd.levels[0].murmur], [0, 0]);
  for (const [from, to] of rules.windows) assert.ok(from <= to);
});

test("every alarm choice plays a sound that exists, and the default is one of them", () => {
  for (const choice of data.alarms.choices) assert.ok(choice.plays in sound.trims, choice.id);
  assert.ok(data.alarms.choices.some((c) => c.id === data.alarms.default));
  assert.equal(soundFor(data.alarms, "not-sure"), "three-beeps");
  assert.equal(soundFor(data.alarms, "unknown"), "three-beeps");
});

test("the sound ends before the class is called back in", () => {
  assert.equal(data.drill.steps.length, 8);
  assert.deepEqual(data.drill.steps.map((s) => s.sound ?? ""), ["", "", "", "", "", "lower", "off", "off"]);
});

test("every source has a link, a reading date and its sentence in both languages", () => {
  const ids = data.sources.sources.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const s of data.sources.sources) {
    assert.equal(new URL(s.url).protocol, "https:", s.id);
    assert.match(s.read, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(s.name && s.supports.en && s.supports.ms, s.id);
    for (const dial of s.dials) assert.ok(data.dials.dials.some((d) => d.id === dial));
  }
});

test("sources named inside a sentence exist, in both languages", () => {
  const ids = new Set(data.sources.sources.map((s) => s.id));
  for (const lang of ["en", "ms"]) {
    const text = JSON.stringify(json(`messages/${lang}.json`).story);
    const named = [...text.matchAll(/\(\{([\w-]+)\}\)/g)].map((m) => m[1]);
    assert.ok(named.length > 0, lang);
    for (const id of named) assert.ok(ids.has(id), `${lang}: ${id}`);
  }
});

test("all eight W3C objectives are covered, with a gap exactly where the data says so", () => {
  const { objectives } = json("data/coga.json");
  assert.equal(objectives.length, 8);
  const { rows } = json("messages/en.json").about.coga;
  assert.deepEqual(objectives.map((o) => o.id).sort(), Object.keys(rows).sort());
  for (const { id, name, gap } of objectives) {
    assert.ok(name.en && name.ms && rows[id].does, id);
    assert.equal(Boolean(rows[id].gap), gap, id);
  }
});

test("the example plan on the home page only uses choices that exist", () => {
  const { plan, example } = data.plan;
  for (const id of example.helps) assert.ok(plan.helps.includes(id), id);
  for (const id of example.signals) assert.ok(plan.signals.includes(id), id);
  assert.ok(plan.tell.includes(example.tell));
});

const label = (group, id) => `${group}:${id}`;
test("an empty plan shows only the boxes to tick; a full one keeps the order of the form", () => {
  const form = data.plan.plan;
  assert.deepEqual(planSections(emptyPlan(), form, null, label).map((s) => s.id), ["before"]);
  const plan = { ...emptyPlan({ meetAt: "The big tree" }), name: " Sam\n", helps: ["hold", "ear-muffs", "nope"], helpsOther: "my blue coat", tell: "that-morning", signals: ["show-page"], practiced: true };
  const sections = planSections(plan, form, { sound: 2, surprise: 0, crowd: 1 }, label);
  assert.deepEqual(Object.fromEntries(sections.map((s) => [s.id, s.items])), {
    name: ["Sam"],
    helps: ["helps:ear-muffs", "helps:hold", "my blue coat"],
    tell: ["tell:that-morning"],
    meetAt: ["The big tree"],
    signals: ["signals:show-page"],
    before: form.before.map((id) => `before:${id}`),
    practiced: ["sound:2", "surprise:0", "crowd:1"],
  });
  assert.ok(!planSections(plan, form, null, label).some((s) => s.id === "practiced"), "no drill yet, nothing to add");
  const text = planText(sections, "My drill plan", "I leave the building.", (id) => id.toUpperCase());
  assert.match(text, /^My drill plan\n\nNAME\nSam\n\nHELPS\n- helps:ear-muffs\n/);
  assert.match(text, /\n\[ \] before:walk-route\n/);
  assert.ok(text.endsWith("I leave the building.\n"));
});

test("the steps page crops inside the scene, has a ring count for every step's sound, and starts off", () => {
  const { rows, rings } = data.plan.pictures;
  assert.ok(rows[0] >= 0 && rows[0] < rows[1], `rows ${rows}`);
  for (const step of data.drill.steps) assert.ok(Number.isInteger(rings[step.sound ?? "on"]), step.id);
  assert.ok(Object.values(rings).every((n) => n >= 0));
  assert.equal(emptyPlan().pictures, false);
  assert.equal(emptyPlan({ meetAt: "The big tree" }).pictures, false);
});
