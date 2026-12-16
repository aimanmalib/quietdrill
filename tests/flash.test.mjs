// The flash check itself, on made-up recordings where the answer is known.
import { test } from "node:test";
import assert from "node:assert/strict";
import { flashDetector } from "../scripts/flash-check.mjs";

const GRID = { columns: 120, rows: 80, cell: 8 }; // 960 x 640 px
const LIMIT = 341 * 256 * 0.25;

/** `color(t, x, y)` = [r, g, b] at time t, for `seconds` at 30 frames a second. */
function record(color, seconds = 3) {
  const detector = flashDetector(GRID);
  for (let f = 0; f < seconds * 30; f++) {
    const rgb = new Uint8Array(GRID.columns * GRID.rows * 3);
    for (let y = 0; y < GRID.rows; y++) for (let x = 0; x < GRID.columns; x++) rgb.set(color(f / 30, x, y), (y * GRID.columns + x) * 3);
    detector.add({ at: f / 30, rgb });
  }
  return detector.result();
}
const WHITE = [255, 255, 255], BLACK = [0, 0, 0], GREY = [128, 128, 128];
const blink = (t, hz) => Math.floor(t * hz * 2) % 2 === 1;
const inside = (x, y, share) => x < Math.sqrt(LIMIT * share) / GRID.cell && y < Math.sqrt(LIMIT * share) / GRID.cell;

test("a still picture, and one slow change, are no flash", () => {
  assert.deepEqual(record(() => GREY).flashes, []);
  assert.deepEqual(record((t) => (t > 1 ? WHITE : BLACK)).flashes, []);
  assert.deepEqual(record((t) => Array(3).fill(Math.round(127 + 127 * Math.sin(t)))).flashes, []);
});

test("a blinking area is found, and only from the size WCAG names", () => {
  assert.ok(record((t) => (blink(t, 2) ? WHITE : BLACK)).flashes.length >= 2);
  assert.ok(record((t, x, y) => (inside(x, y, 1.2) && blink(t, 2) ? WHITE : BLACK)).flashes.length >= 2);
  const small = record((t, x, y) => (inside(x, y, 0.8) && blink(t, 2) ? WHITE : BLACK));
  assert.deepEqual(small.flashes, []);
  assert.ok(small.largestShareOfLimit > 0.6 && small.largestShareOfLimit < 1, String(small.largestShareOfLimit));
});

test("a single there-and-back within a second is already counted", () => {
  assert.equal(record((t) => (t > 1 && t < 1.3 ? WHITE : GREY)).flashes.length, 1);
  assert.equal(record((t) => (t > 1 && t < 2.5 ? WHITE : GREY)).flashes.length, 0);
});

test("a change that takes several frames each way counts as well", () => {
  assert.ok(record((t) => Array(3).fill(Math.round(127 + 127 * Math.sin(t * 2 * Math.PI * 2)))).flashes.length >= 2);
});

test("small changes and changes between two bright tones do not count; saturated red does", () => {
  assert.deepEqual(record((t) => (blink(t, 2) ? [130, 130, 130] : [120, 120, 120])).flashes, []);
  assert.deepEqual(record((t) => (blink(t, 2) ? WHITE : [233, 233, 233])).flashes, []);
  // Red that barely changes in lightness: only the red rule can see it.
  assert.ok(record((t) => (blink(t, 2) ? [150, 0, 0] : [70, 45, 45])).flashes.length >= 2);
});

test("someone walking by is movement, not a flash; the same shape blinking in place is", () => {
  const person = (x, y, left) => x * GRID.cell >= left && x * GRID.cell < left + 60 && y < 40; // 60 x 320 px, 0.88 of the limit
  const walking = record((t, x, y) => (person(x, y, t * 300) ? BLACK : WHITE));
  assert.deepEqual(walking.flashes, []);
  const wide = (x, y) => x * GRID.cell < 120 && y < 40;
  assert.ok(record((t, x, y) => (wide(x, y) && blink(t, 2) ? BLACK : WHITE)).flashes.length >= 2);
});

test("a flash says when and where it was", () => {
  const { flashes } = record((t, x, y) => (inside(x - 10, y - 10, 1.2) && x >= 10 && y >= 10 && t > 1 && t < 1.3 ? WHITE : BLACK));
  assert.equal(flashes.length, 1);
  assert.ok(Math.abs(flashes[0].at - 1.3) < 0.05, String(flashes[0].at));
  assert.deepEqual(flashes[0].box.slice(0, 2), [80, 80]);
});
