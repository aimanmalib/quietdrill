// The Devpost answers live in docs/hantar/SUBMISSION.md. These tests keep the form limits, the sections the
// description promises, and the rule that every source it names is a linked entry in data/sources.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { data, root } from "./support/data.mjs";

const text = readFileSync(join(root, "docs/hantar/SUBMISSION.md"), "utf8");

function field(title) {
  const start = text.indexOf(`\n## ${title}\n`);
  assert.notEqual(start, -1, `missing field ${title}`);
  const body = text.slice(start + title.length + 5);
  const end = body.search(/\n## /);
  return (end === -1 ? body : body.slice(0, end)).trim();
}

const description = text.slice(text.indexOf("<!-- description start -->"), text.indexOf("<!-- description end -->"));

test("name and tagline fit the Devpost limits", () => {
  assert.equal(field("Project name"), "Quiet Drill");
  const tagline = field("Tagline");
  assert.ok(tagline.length > 0 && tagline.length <= 200, `tagline is ${tagline.length} characters`);
  assert.doesNotMatch(tagline, /\n/);
});

test("the description has its sections, in order, and no placeholders", () => {
  assert.ok(description.length > 0, "description markers missing");
  const headings = [...description.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
  const wanted = ["The barrier", "What it does", "Try it in one minute", "What is different", "Privacy, autonomy and diverse needs", "What we know, and what we don't", "Does it keep its promise?", "How it meets the judging criteria", "What's next", "How it is built"];
  assert.deepEqual(headings, wanted, "the description sections, in this order and no others");
  // It opens with who built it, then the first section.
  const lines = description.split("\n");
  assert.equal(lines[1], "I'm a diploma student in Malaysia, and I built Quiet Drill on my own for this hackathon.");
  assert.equal(lines[2], "");
  assert.equal(lines[3], "### The barrier");
  for (const criterion of ["Impact & Relevance", "Creativity & Originality", "Execution & Functionality", "Accessibility & Inclusive Design"]) {
    assert.match(description, new RegExp(`\\*${criterion}\\.\\*`), criterion);
  }
  assert.doesNotMatch(text, /\b(TODO|TBD|lorem)\b/i);
  assert.doesNotMatch(text, /\[[A-Z ]{4,}\]/);
});

test("every link in the description is a source from data/sources.json", () => {
  const known = new Set(data.sources.sources.map((s) => s.url));
  const links = [...description.matchAll(/\]\((https?:[^)\s]+)\)/g)].map((m) => m[1]);
  assert.ok(links.length >= 5, `only ${links.length} sources linked`);
  for (const url of links) assert.ok(known.has(url), `${url} is not in data/sources.json`);
});

test("one Built with line, and the live site is the link judges open", () => {
  const built = field("Built with");
  assert.equal(built.split("\n").length, 1);
  assert.ok(built.split(" · ").length >= 5);
  assert.match(field("Try it"), /https:\/\/quietdrill\.aimanmalib\.com\//);
});

// The measured numbers in the description come from docs/EVIDENCE.md. When the evidence is written again and a
// number changes, this test fails until the description says the new number.
const evidence = readFileSync(join(root, "docs/EVIDENCE.md"), "utf8");

function section(title) {
  const start = description.indexOf(`### ${title}\n`);
  assert.notEqual(start, -1, `missing section ${title}`);
  const rest = description.slice(start + title.length + 5);
  const end = rest.search(/\n### /);
  return end === -1 ? rest : rest.slice(0, end);
}

test("the test counts in the description are the ones in docs/EVIDENCE.md", () => {
  const measured = evidence.match(/(\d[\d,]*) unit tests and (\d[\d,]*) browser tests passed/);
  assert.ok(measured, "EVIDENCE.md has no test count");
  const said = description.match(/(\d[\d,]*) unit tests and (\d[\d,]*) browser tests pass/);
  assert.ok(said, "the description has no test count");
  assert.deepEqual(said.slice(1), measured.slice(1));
});

test("every number in the promise table and the criteria comes from docs/EVIDENCE.md", () => {
  // SDG numbers name United Nations goals and WCAG 2.2 / A4 are names, not measurements.
  const text = (section("Does it keep its promise?") + section("How it meets the judging criteria")).replace(/SDG \d+|WCAG 2\.2|\bA4\b/g, "");
  // A number is checked together with "of N" or the unit after it, so a count cannot match some other count.
  const units = "checks|sequences|dB\\(A\\)|px|unit|browser|violations|presses";
  const found = [...text.matchAll(new RegExp(`\\d[\\d,]*(?:\\.\\d+)?%?(?: of \\d[\\d,]*| (?:${units}))?`, "g"))].map((m) => m[0]);
  assert.ok(found.length >= 15, `only ${found.length} numbers found`);
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const n of found) assert.match(evidence, new RegExp(`(^|[^\\d.,])${escape(n)}(?![\\d]|[.,]\\d)`), `${n} is not in docs/EVIDENCE.md`);
});
