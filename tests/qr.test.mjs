import { test } from "node:test";
import assert from "node:assert/strict";
import { qrPath } from "../lib/qr.ts";
import { data, json } from "./support/data.mjs";

const setup = data.plan.setup;
const qrPx = Number(json("design/tokens.json").layout.qr.replace("px", ""));

test("the longest link that still gets a QR code fits the code's width with modules of 3 px or more", () => {
  const link = `https://example.org/#s=${"A".repeat(setup.qrMax - 23)}`;
  assert.equal(link.length, setup.qrMax);
  const { d, size, modules } = qrPath(link, setup.qrEcc, setup.qrMargin);
  assert.equal(size, modules + 2 * setup.qrMargin);
  assert.equal((modules - 17) % 4, 0, "a QR size is 17 + 4 × version");
  assert.ok(qrPx / size >= 3, `${(qrPx / size).toFixed(2)} px per module`);
  assert.match(d, /^(M\d+ \d+h1v1h-1z)+$/);
});

test("the quiet zone is empty: no dark module inside the margin", () => {
  const { d, size } = qrPath("https://example.org/#s=eyJ2IjoxfQ", setup.qrEcc, setup.qrMargin);
  for (const [, x, y] of d.matchAll(/M(\d+) (\d+)/g)) {
    assert.ok(+x >= setup.qrMargin && +x < size - setup.qrMargin && +y >= setup.qrMargin && +y < size - setup.qrMargin, `${x},${y}`);
  }
});
