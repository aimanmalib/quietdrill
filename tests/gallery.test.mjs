// The gallery: the pictures scripts/capture.mjs took (docs/images/capture.json), their size, the README text that
// describes them, the upload list in docs/hantar/SUBMISSION.md, and the card "What we measured" against docs/EVIDENCE.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { json, root } from "./support/data.mjs";
import { measuredCard } from "../scripts/card.mjs";

const record = json("docs/images/capture.json");
const read = (file) => readFileSync(join(root, file), "utf8");

function pngSize(file) {
  const head = readFileSync(join(root, "docs/images", file)).subarray(0, 24);
  assert.equal(head.toString("latin1", 1, 4), "PNG", `${file} is not a PNG`);
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

test("the gallery has at least six pictures, each 1500×1000", () => {
  assert.ok(record.images.length >= 6, `only ${record.images.length} pictures`);
  assert.equal(new Set(record.images).size, record.images.length);
  for (const file of record.images) {
    assert.ok(existsSync(join(root, "docs/images", file)), `${file} missing`);
    assert.deepEqual(pngSize(file), { width: 1500, height: 1000 }, file);
  }
});

test("the README shows every picture with a description, and each picture once", () => {
  const readme = read("README.md");
  for (const file of record.images) {
    const uses = [...readme.matchAll(new RegExp(`!\\[([^\\]]*)\\]\\(docs/images/${file.replace(".", "\\.")}\\)`, "g"))];
    assert.equal(uses.length, 1, `${file} appears ${uses.length} times`);
    assert.ok(uses[0][1].split(" ").length >= 8, `${file} has a short description`);
  }
});

test("pictures in the Malay README also have a description", () => {
  for (const [, alt, file] of read("README.ms.md").matchAll(/!\[([^\]]*)\]\(docs\/images\/([^)]+)\)/g)) {
    assert.ok(record.images.includes(file), `${file} is not in capture.json`);
    assert.ok(alt.split(" ").length >= 8, `${file} has a short description`);
  }
});

test("the upload list in the submission text names the pictures in order, each with a caption", () => {
  const text = read("docs/hantar/SUBMISSION.md");
  const list = text.slice(text.indexOf("\n## Image gallery\n"));
  assert.ok(list.length > 20, "no Image gallery section");
  const rows = [...list.matchAll(/^\d+\. `([^`]+)`: (.+)$/gm)];
  assert.deepEqual(rows.map((r) => r[1]), record.images);
  for (const [, file, caption] of rows) assert.ok(caption.length >= 20 && caption.length <= 140, `${file} caption is ${caption.length} characters`);
});

test("the card picture says the numbers that docs/EVIDENCE.md says now", () => {
  assert.ok(record.images.includes("7-what-we-measured.png"));
  assert.deepEqual(record.card, measuredCard(read("docs/EVIDENCE.md")), "run node scripts/capture.mjs again");
});

test("the card reader notices a changed number and a missing row", () => {
  const evidence = read("docs/EVIDENCE.md");
  const changed = evidence.replace(/differ by [\d.]+ dB/, "differ by 99.99 dB");
  assert.notEqual(changed, evidence);
  assert.notDeepEqual(measuredCard(changed), measuredCard(evidence));
  assert.throws(() => measuredCard(evidence.replace(/^\| H4 \|.*$/m, "")), /H4/);
});
