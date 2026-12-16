// More contrast and forced colors (PRD 5.10, Display): the colors come from design/tokens.json and are checked here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../scripts/tokens.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const tokens = read("design/tokens.json");
const config = read("kit.config.json");

test("More contrast: text, second text and control lines reach 7:1 on page and surface, in Light and Dim", () => {
  const { checks } = build(tokens, config);
  for (const theme of ["light", "dim"]) {
    for (const part of ["text on", "second text on", "control line on"]) {
      for (const ground of ["page", "surface"]) {
        const row = checks.find(([name]) => name === `${theme}, more contrast: ${part} ${ground}`);
        assert.ok(row, `${theme} ${part} ${ground} is checked`);
        assert.ok(row[1] >= 7, `${row[0]} is ${row[1].toFixed(2)}:1`);
      }
    }
  }
});

test("a token set whose More contrast control line is under 7:1 does not build", () => {
  const weak = structuredClone(tokens);
  weak.color.more.light.control = weak.color.light.control;
  assert.throws(() => build(weak, config), /light, more contrast: control line/);
});

test("the Display setting, the device setting and forced colors each reach the colors", () => {
  const { css } = build(tokens, config);
  assert.match(css, /@media \(prefers-contrast: more\) \{ :root \{ --foreground:/);
  assert.match(css, /:root\[data-contrast="more"\] \{ --foreground:/);
  const forced = css.match(/@media \(forced-colors: active\) \{[^\n]*/)?.[0] ?? "";
  for (const name of ["background", "foreground", "wall", "floor", "outside", "crowd", "alarm", "primary", "input", "strip"]) {
    assert.match(forced, new RegExp(`--${name}: [A-Za-z]+;`), `--${name} is a system color in forced colors`);
  }
  const display = read("data/display.json");
  assert.deepEqual(display.contrasts, ["system", "more"]);
});
