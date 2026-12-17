// scripts/orca/transcript.mjs turns Orca's log into docs/SCREEN-READER-ORCA.md and gives scripts/evidence.mjs its
// screen reader line. The run output below is made up for the test; the real one comes from scripts/orca/run.sh.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { orcaLink, parseRun, readOrcaDoc, readerNote, toMarkdown } from "../scripts/orca/transcript.mjs";

const RUN = `apt noise before the block
=== ORCA BEGIN ===
site: https://example.test
date: 2026-01-02T03:04:05Z
orca: 99.1
firefox: Mozilla Firefox 200.0
--- First screen
10:00:00.1 - SPEECH OUTPUT: 'Page has 3 headings.' {'established': False, 'family': {'name': None}}
--- Start
10:00:01.1 - SPEECH OUTPUT: 'tab' {'established': False}
10:00:01.2 - SPEECH OUTPUT: 'Start the drill push button.' {'established': False}
10:00:01.3 - SPEECH OUTPUT: 'return' {'established': False}
10:00:01.4 - SPEECH OUTPUT: "Don't run [now]." {'established': False}
--- Empty
=== ORCA END ===
after the block`;

const dir = mkdtempSync(join(tmpdir(), "quietdrill-orca-"));
after(() => rmSync(dir, { recursive: true, force: true }));

test("the run output is read into sections of phrases, with versions", () => {
  const run = parseRun(RUN);
  assert.equal(run.orca, "99.1");
  assert.equal(run.firefox, "Mozilla Firefox 200.0");
  assert.deepEqual(run.sections.map((s) => s.name), ["First screen", "Start", "Empty"]);
  assert.deepEqual(run.sections[1].said, ["tab", "Start the drill push button.", "return", "Don't run [now]."]);
  assert.throws(() => parseRun("no block here"), /no Orca block/);
});

test("the transcript shows keys as keys, escapes markdown, counts only speech, and names the version", () => {
  const md = toMarkdown(parseRun(RUN), "v9.9.9");
  assert.match(md, /- \*Key: Tab\*/);
  assert.match(md, /- \*Key: Enter\*/);
  assert.match(md, /- Don't run \\\[now\\\]\./);
  assert.match(md, /Orca said 3 phrases/);
  assert.match(md, /version v9\.9\.9/);
  assert.match(md, /## Empty\n\n- \(nothing\)/);
});

test("with no Orca transcript, the evidence says the screen reader was simulated and links nothing new", () => {
  const orca = readOrcaDoc(join(dir, "missing.md"));
  assert.equal(orca, null);
  assert.match(readerNote(orca, "Chromium"), /^The screen reader was simulated, in Chromium\./);
  assert.doesNotMatch(readerNote(orca, "Chromium"), /Orca/);
  assert.equal(orcaLink(orca), "");
});

test("with an Orca transcript, the evidence names Orca and Firefox and links the transcript", () => {
  const file = join(dir, "SCREEN-READER-ORCA.md");
  writeFileSync(file, toMarkdown(parseRun(RUN), "v9.9.9"));
  const orca = readOrcaDoc(file);
  assert.deepEqual(orca, { orca: "99.1", firefox: "Mozilla Firefox 200.0" });
  const note = readerNote(orca, "Chromium");
  assert.match(note, /^Orca 99\.1, a real screen reader, went through the live site with Mozilla Firefox 200\.0 on Linux/);
  assert.match(note, /\[SCREEN-READER-ORCA\.md\]\(SCREEN-READER-ORCA\.md\)/);
  assert.match(note, /The other screen reader was simulated, in Chromium\./);
  assert.match(orcaLink(orca), /SCREEN-READER-ORCA\.md/);
});
