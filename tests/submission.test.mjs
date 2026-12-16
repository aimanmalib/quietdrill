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
  const wanted = ["The barrier", "What it does", "What is different", "What we know, and what we don't", "How it meets the judging criteria", "What's next", "Try it in one minute"];
  let at = -1;
  for (const h of wanted) {
    const i = headings.indexOf(h);
    assert.ok(i > at, `${h} missing or out of order`);
    at = i;
  }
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
