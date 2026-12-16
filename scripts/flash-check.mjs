// Finds flashes in a recording of the screen, by the definition WCAG 2.3.1 uses: a pair of opposing changes in relative
// luminance of 10% or more, where the darker side is below 0.80; or a pair of opposing changes involving a saturated
// red. The standard allows three per second on a large area. This check is stricter: one pair on that area is a flash.
// Plain arithmetic on numbers, no browser: tests/flash.test.mjs feeds it made-up recordings, tests/e2e/flash.spec.ts real ones.
export const RULES = {
  step: 0.1, // change in relative luminance that counts
  dark: 0.8, // the darker side of the change is below this
  red: 20, // change in (R - G - B) x 320 that counts for red, WCAG 2.2 "general flash and red flash thresholds"
  redShare: 0.8, // R / (R + G + B) of a saturated red
  seconds: 1, // there and back within this time is a pair
  // Pairs that end within this time of each other happen together, and their areas add up. WCAG counts "the combined area
  // of flashes occurring concurrently". Someone walking by covers and uncovers one place after the other: that is
  // movement, and without this window the whole path of a second would be added up as one flash.
  together: 0.2,
  // A quarter of a 341 x 256 px field of view: 21,824 px.
  field: { width: 341, height: 256, share: 0.25 },
};

const linear = Float32Array.from({ length: 256 }, (_, v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));

/** Follows one quantity per cell and reports when it has gone one way by `step` and then back by `step`. */
function follower(cells, step, counts) {
  const low = new Float32Array(cells), high = new Float32Array(cells), turn = new Int8Array(cells);
  const turnedAt = new Float64Array(cells).fill(-Infinity);
  let first = true;
  return (values, at, seconds, mark) => {
    for (let i = 0; i < cells; i++) {
      const v = values[i];
      if (first) { low[i] = high[i] = v; continue; }
      if (v > high[i]) high[i] = v;
      if (v < low[i]) low[i] = v;
      const up = v - low[i] >= step && turn[i] !== 1 && counts(low[i], i);
      const down = high[i] - v >= step && turn[i] !== -1 && counts(v, i);
      if (!up && !down) {
        // Keep following the same direction: the far end moves along with it.
        if (turn[i] === 1 && v === high[i]) low[i] = v;
        if (turn[i] === -1 && v === low[i]) high[i] = v;
        continue;
      }
      if (turn[i] !== 0 && at - turnedAt[i] <= seconds) mark(i);
      turn[i] = up ? 1 : -1;
      turnedAt[i] = at;
      low[i] = high[i] = v;
    }
    first = false;
  };
}

/** The largest number of marked cells inside any field of view. */
function densest(marked, columns, rows, width, height) {
  const sums = new Uint32Array((columns + 1) * (rows + 1));
  for (let y = 1; y <= rows; y++) {
    for (let x = 1; x <= columns; x++) {
      sums[y * (columns + 1) + x] = marked[(y - 1) * columns + x - 1] + sums[(y - 1) * (columns + 1) + x] + sums[y * (columns + 1) + x - 1] - sums[(y - 1) * (columns + 1) + x - 1];
    }
  }
  let most = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const x2 = Math.min(columns, x + width), y2 = Math.min(rows, y + height);
      most = Math.max(most, sums[y2 * (columns + 1) + x2] - sums[y * (columns + 1) + x2] - sums[y2 * (columns + 1) + x] + sums[y * (columns + 1) + x]);
    }
  }
  return most;
}

/** Where the marked cells are, in CSS px: [left, top, right, bottom]. Only for the error message. */
function bounds(marked, columns, cell) {
  const xs = [], ys = [];
  marked.forEach((on, i) => on && (xs.push(i % columns), ys.push(Math.floor(i / columns))));
  const least = (v) => v.reduce((a, b) => Math.min(a, b)), most = (v) => v.reduce((a, b) => Math.max(a, b));
  return [least(xs), least(ys), most(xs) + 1, most(ys) + 1].map((v) => v * cell);
}

/**
 * Feed frames in order: `add({ at, rgb })`, `at` in seconds, `rgb` = columns x rows x 3 bytes, one cell per `cell` CSS px.
 * `result()` = frames seen, flashes found, and the largest area (as a share of the limit) that ever
 * changed there and back together, with when and where that was. A flash = { at: seconds since the first frame, box: where, share: of the limit }.
 */
export function flashDetector({ columns, rows, cell }, rules = RULES) {
  const cells = columns * rows;
  const light = new Float32Array(cells), red = new Float32Array(cells);
  const saturated = new Uint8Array(cells), wasSaturated = new Uint8Array(cells);
  const followLight = follower(cells, rules.step, (darker) => darker < rules.dark);
  const followRed = follower(cells, rules.red, (_, i) => saturated[i] || wasSaturated[i]);
  const pairAt = new Float64Array(cells).fill(-Infinity);
  const marked = new Uint8Array(cells);
  const limit = (rules.field.width * rules.field.height * rules.field.share) / cell ** 2;
  const size = [Math.ceil(rules.field.width / cell), Math.ceil(rules.field.height / cell)];
  const flashes = [];
  let frames = 0, most = 0, busiest = null, quietUntil = -Infinity, last = 0, began = null;
  return {
    add({ at, rgb }) {
      began ??= at;
      for (let i = 0; i < cells; i++) {
        const r = linear[rgb[i * 3]], g = linear[rgb[i * 3 + 1]], b = linear[rgb[i * 3 + 2]];
        light[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        red[i] = Math.max(0, r - g - b) * 320;
        wasSaturated[i] = saturated[i];
        saturated[i] = r + g + b > 0 && r / (r + g + b) >= rules.redShare ? 1 : 0;
      }
      let any = false;
      const mark = (i) => { pairAt[i] = at; any = true; };
      followLight(light, at, rules.seconds, mark);
      followRed(red, at, rules.seconds, mark);
      frames++;
      last = at;
      if (!any) return;
      for (let i = 0; i < cells; i++) marked[i] = at - pairAt[i] <= rules.together ? 1 : 0;
      const area = densest(marked, columns, rows, ...size);
      if (area > most) {
        most = area;
        busiest = { at: +(at - began).toFixed(2), box: bounds(marked, columns, cell) };
      }
      if (area >= limit && at > quietUntil) {
        flashes.push({ at: +(at - began).toFixed(2), box: bounds(marked, columns, cell), share: +(area / limit).toFixed(2) });
        quietUntil = at + rules.seconds;
      }
    },
    result: () => ({ frames, seconds: began === null ? 0 : +(last - began).toFixed(1), flashes, largestShareOfLimit: +(most / limit).toFixed(2), busiest }),
  };
}
