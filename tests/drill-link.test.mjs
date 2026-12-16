import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { cleanText, decodeSetup, encodeSetup } from "../lib/drill/link.ts";
import { data } from "./support/data.mjs";

const rules = data.plan.setup;
const alarms = data.alarms.choices.map((c) => c.id);
const TODAY = "2026-12-16";
const read = (fragment, today = TODAY) => decodeSetup(fragment, rules, alarms, today);
const raw = (value) => `#s=${Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url")}`;
const full = { alarm: "bell", meetAt: "The big tree", leader: "Ms. Tan", minutes: 10, date: "2026-12-17", time: "morning", note: "It may rain. Bring a coat." };

test("a setup survives the trip through the link", () => {
  assert.deepEqual(read(`#${encodeSetup(full, rules)}`), { status: "ok", setup: full });
  assert.deepEqual(read(encodeSetup({}, rules)), { status: "ok", setup: {} });
});

test("any text a teacher can type survives, and the link always fits", () => {
  const text = (max) => fc.string({ unit: "binary", maxLength: max * 2 });
  fc.assert(
    fc.property(text(rules.meetAtMax), text(rules.leaderMax), text(rules.noteMax), fc.constantFrom(...alarms), (meetAt, leader, note, alarm) => {
      const link = encodeSetup({ ...full, alarm, meetAt, leader, note }, rules);
      assert.ok(link.length + 1 <= rules.linkMax, `${link.length}`);
      assert.match(link, /^s=[\w-]+$/);
      const { status, setup } = read(`#${link}`);
      assert.equal(status, "ok");
      assert.equal(setup.meetAt ?? "", cleanText(meetAt, rules.meetAtMax));
      assert.equal(setup.leader ?? "", cleanText(leader, rules.leaderMax));
      assert.equal(setup.note ?? "", cleanText(note, rules.noteMax));
    }),
    { seed: 20261216, numRuns: 2000 },
  );
  const widest = { ...full, meetAt: "漢".repeat(rules.meetAtMax), leader: "漢".repeat(rules.leaderMax), note: "漢".repeat(rules.noteMax) };
  assert.equal(read(encodeSetup(widest, rules)).status, "ok");
});

test("a broken link is called broken, and other fragments are left alone", () => {
  for (const fragment of ["", "#main", "#plan"]) assert.deepEqual(read(fragment), { status: "none" });
  const bad = {
    "not base64": "#s=%%%", empty: "#s=", "not JSON": raw("{"), "not UTF-8": "#s=_w", "a list": raw([1]), null: raw("null"),
    "no version": raw({ a: "bell" }), "other version": raw({ v: 2 }), "unknown alarm": raw({ v: 1, a: "siren" }),
    "text as number": raw({ v: 1, m: 4 }), "text too long": raw({ v: 1, n: "x".repeat(rules.noteMax + 1) }),
    "minutes not offered": raw({ v: 1, t: 7 }), "minutes as text": raw({ v: 1, t: "10" }), "no such day": raw({ v: 1, d: "2026-02-30" }),
    "unknown time": raw({ v: 1, d: "2026-12-17", p: "night" }), "too long": raw({ v: 1, x: "x".repeat(rules.linkMax) }),
  };
  for (const [name, fragment] of Object.entries(bad)) assert.deepEqual(read(fragment), { status: "broken" }, name);
  fc.assert(fc.property(fc.string({ maxLength: 300 }), (s) => void read(`#s=${s}`)), { seed: 1 }); // never throws
});

test("a link cannot set a dial: unknown keys are ignored", () => {
  const { setup } = read(raw({ v: 1, a: "bell", sound: 4, dials: { sound: 4 }, __proto__: { x: 1 } }));
  assert.deepEqual(setup, { alarm: "bell" });
});

test("a drill date that has passed is dropped; today still counts", () => {
  const link = encodeSetup(full, rules);
  assert.equal(read(link, "2026-12-17").setup.date, "2026-12-17");
  const late = read(link, "2026-12-18").setup;
  assert.deepEqual([late.date, late.time, late.leader], [undefined, undefined, full.leader]);
});

test("control and direction characters become spaces", () => {
  const hidden = (code) => String.fromCharCode(code);
  assert.equal(cleanText(`a${hidden(0)}b${hidden(0x202e)}c\n\n d `, 40), "a b c d");
  assert.deepEqual(read(raw({ v: 1, n: `x${hidden(7)}y` })).setup, { note: "x y" });
});
