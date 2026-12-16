// Writes docs/EVIDENCE.md and docs/SCREEN-READER.md from what the tests printed. No number is typed by hand.
//   node scripts/evidence.mjs gate.log live.log …  read finished runs
//   node scripts/evidence.mjs                     run the test gate and the live checks now, then write
//   node scripts/evidence.mjs --check             is the evidence still about this code? (only NOT_MEASURED may have changed)
// Ends with an error, and writes nothing, when a result is missing, misses its goal, or belongs to another commit.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const EVIDENCE = join(root, "docs/EVIDENCE.md");
const READER = join(root, "docs/SCREEN-READER.md");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const fail = (message) => {
  console.error(`evidence: ${message}`);
  process.exit(1);
};

// What cannot change a measured number: the documents, and the pictures and the video made from the live site.
// Anything else that changes makes the evidence old.
const NOT_MEASURED = ["docs", "*.md", "brand", "video", ".github", ".pagar", "scripts/capture.mjs"];

if (process.argv[2] === "--check") {
  const measured = readFileSync(EVIDENCE, "utf8").match(/commit `([0-9a-f]{40})`/)?.[1] ?? fail("no commit in docs/EVIDENCE.md");
  const changed = git("diff", "--name-only", measured, "HEAD", "--", ".",
    ...NOT_MEASURED.map((path) => `:(glob,exclude)${path}`), ...NOT_MEASURED.map((path) => `:(glob,exclude)${path}/**`));
  if (changed) fail(`measured at ${measured}, but the code has changed since:\n${changed}`);
  console.log(`evidence: still about this code (measured at ${measured})`);
  process.exit(0);
}

function runNow(command, args) {
  const { status, stdout } = spawnSync(command, args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 28 });
  if (status !== 0) fail(`${command} ${args.join(" ")} ended with ${status}\n${stdout.slice(-4000)}`);
  return stdout;
}
const files = process.argv.slice(2);
const logs = files.length
  ? files.map((file) => readFileSync(file, "utf8"))
  : [runNow("bash", ["scripts/gerbang-ujian.sh"]), runNow(process.execPath, ["scripts/live-checks.mjs"])];
const log = logs.join("\n").replace(/\u001b\[[0-9;]*m/g, "");

const results = {};
for (const line of log.split("\n")) {
  const found = line.match(/(?:^|\s)(H\d+|READER|MACHINE) (\{.*\})\s*$/);
  if (found) (results[found[1]] ??= []).push(JSON.parse(found[2]));
}
const head = git("rev-parse", "HEAD");
const gate = log.match(/gate: commit ([0-9a-f]{40}), (\d+) uncommitted/) ?? fail("no test gate in the log");
if (gate[1] !== head || gate[2] !== "0") fail(`the test gate ran on ${gate[1]} with ${gate[2]} uncommitted files, HEAD is ${head}`);
if (!/gate: all green/.test(log)) fail("the test gate is not green");
const live = log.match(/live: commit ([0-9a-f]{40}), version (v[\d.]+)/);
if (live && live[1] !== head) fail(`the live checks ran on ${live[1]}, HEAD is ${head}`);
if (!live) fail("the live checks did not deploy this commit (run scripts/live-checks.mjs --deploy vX.Y.Z)");
const count = (label) => log.match(new RegExp(`gate: ${label} ok: .*?(\\d+)`))?.[1] ?? fail(`no count of ${label} tests`);

// ---- one row per promise: is the goal met, and what was measured ----
const of = (id, test = () => true) => {
  const rows = (results[id] ?? []).filter(test);
  if (!rows.length) fail(`${id}: no result in the log`);
  return rows;
};
const names = { chromium: "Chromium", webkit: "WebKit", firefox: "Firefox" };
const list = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const browsers = (rows) => list([...new Set(rows.map((r) => names[r.browser] ?? r.browser))].sort());
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
const max = (rows, key) => Math.max(...rows.map((r) => r[key]));
// The two engines every goal is measured in. Firefox runs two files on top (playwright.config.ts) and is named when it did.
const both = (rows) => ["chromium", "webkit"].every((b) => rows.some((r) => r.browser === b));
const n = (value) => value.toLocaleString("en-US");

const h1 = of("H1", (r) => r.live);
const h2 = of("H2", (r) => r.sequences)[0], mutants = of("H2", (r) => r.mutants)[0];
const h3 = of("H3", (r) => r.sounds), stops = of("H3", (r) => r.pressedAtS), oneGain = of("H3", (r) => r.oneGain);
const h4 = of("H4");
const h5 = of("H5", (r) => r.to), esc = of("H5", (r) => r.esc);
const h6 = of("H6");
const h7 = of("H7"), h7Live = of("H7", (r) => r.live);
const h8 = of("H8")[0];
const h9 = of("H9")[0];
const h10 = of("H10", (r) => r.of), h10Pages = of("H10", (r) => r.pagesWithoutSidewaysScroll);
const h11 = of("H11");
const h12 = of("H12")[0];
const reader = of("READER");
const machine = of("MACHINE")[0];
if (machine.load > machine.cores) fail(`the live site was measured from a busy machine (load ${machine.load} on ${machine.cores} cores)`);
const review = {};
for (const r of h4) for (const [rule, nodes] of Object.entries(r.needsReview)) review[rule] = (review[rule] ?? 0) + nodes;

const ROWS = [
  ["H1", "A judge reaches the first step on the live site", "2 clicks and 10 s at most, no account",
    both(h1) && max(h1, "clicks") <= 2 && max(h1, "seconds") <= 10,
    `${max(h1, "clicks")} click, ${h1.map((r) => `${r.seconds} s in ${names[r.browser]}`).join(", ")}`],
  ["H2", "Nothing goes above what the student set, and nothing goes up after Start", "0 broken rules in 10,000 sequences",
    h2.violations === 0 && h2.sequences >= 10_000 && mutants.caught === mutants.mutants,
    `${h2.violations} broken in ${n(h2.sequences)} generated sequences (seed ${h2.seed}); ${mutants.caught} of ${mutants.mutants} deliberately broken copies noticed`],
  ["H3", "The sound limit", "Never above the limit, level 0 is exactly zero, alarms within 1 dB(A) of each other, silent 150 ms after Stop",
    both(h3) && both(stops) && max(h3, "overLimit") === 0 && max(h3, "peakAtLevel0") === 0 && max(h3, "spreadDbA") <= 1 && max(stops, "afterStop") === 0,
    `${h3[0].sounds} alarms x ${h3[0].levels} levels in ${browsers(h3)}: ${max(h3, "overLimit")} over the limit, level 0 peaks at ${max(h3, "peakAtLevel0")}, alarms differ by ${max(h3, "spreadDbA")} dB(A); Stop pressed at ${stops[0].pressedAtS.join(", ")} s leaves ${max(stops, "afterStop")} after ${stops[0].withinMs} ms`],
  ["H4", "Automatic accessibility check (axe-core, WCAG 2.2 A and AA)", "0 violations in every state, theme and language",
    both(h4) && h4.length === 16 && sum(h4, "violations") === 0,
    `${sum(h4, "violations")} violations in ${n(sum(h4, "states"))} checks: ${sum(h4, "states") / 8} states x 2 themes x 2 languages x ${browsers(h4)}`],
  ["H5", "Keyboard only", "The whole way to the print preview; Next is the first Tab and Stop the second; Esc works in four phases",
    both(h5) && both(esc) && h5.every((r) => r.stepsWithNextFirstStopSecond === 8) && esc.every((r) => r.esc.length === 4),
    `${h5[0].from} to ${h5[0].to} in ${browsers(h5)}; Next first and Stop second on ${h5[0].stepsWithNextFirstStopSecond} of 8 steps; Esc works in ${esc[0].esc.join(", ")}`],
  ["H6", "Nothing flashes (WCAG 2.3.1)", "0 flashes in 60 s with every dial at the top, Light and Dim",
    new Set(h6.map((r) => r.theme)).size === 2 && sum(h6, "flashes") === 0 && h6.every((r) => r.recordedS >= 60),
    `${sum(h6, "flashes")} flashes in ${h6.length} recordings of ${Math.min(...h6.map((r) => r.recordedS))} s or more (${n(sum(h6, "frames"))} frames, Chromium, ${[...new Set(h6.map((r) => r.view))].join(" and ")})`],
  ["H7", "Privacy", "0 requests to other hosts, only GET, 0 of 12 marked texts sent or stored, one cookie (`lang`)",
    both(h7Live) && ["otherHosts", "notGet", "marksSent", "marksStored"].every((key) => sum(h7, key) === 0) && h7.every((r) => r.cookies.join() === "lang"),
    `${sum(h7, "otherHosts")} other hosts, ${sum(h7, "notGet")} requests that are not GET, ${sum(h7, "marksSent") + sum(h7, "marksStored")} of ${h7[0].marks} marks found in ${n(sum(h7, "requests"))} requests, storage and cookies; ${browsers(h7)}, test build and live site`],
  ["H8", "Easy to read", "Grade 3 or lower, no sentence over 15 words",
    h8.grade <= 3 && h8.fullSentencesGrade <= 3 && h8.hardestGrade <= 3 && h8.longestWords <= 15,
    `Flesch-Kincaid grade ${h8.grade} over ${n(h8.words)} words, ${h8.fullSentencesGrade} counting full sentences only; hardest part ("${h8.hardestPart}") ${h8.hardestGrade}; longest sentence ${h8.longestWords} words`],
  ["H9", "The printed plan", "Exactly 1 page, A4 and Letter, every field full",
    h9.pages.length === 4 && h9.pages.every((p) => p.endsWith(": 1")),
    `Pages: ${h9.pages.join(", ")} (Chromium only, printed at 150% text in Dim)`],
  ["H10", "Layout", "No sideways scrolling at 320 px and at 200% zoom; Stop wholly on the screen; touch targets 44 px, Next and Stop 56 px",
    both(h10) && both(h10Pages) && h10.every((r) => r.stopOnScreen === r.of),
    `Stop on the screen in ${sum(h10, "stopOnScreen")} of ${sum(h10, "of")} layouts, 0 pages scroll sideways in ${sum(h10Pages, "pagesWithoutSidewaysScroll")} checks; ${browsers(h10)}`],
  ["H11", "Lighthouse on the live site, mobile", "Accessibility 100; Performance 90 or more, median of 3 runs",
    h11.length === 4 && h11.every((r) => r.accessibility === 100 && r.performance >= 90 && r.slowestMachineIndex >= 1000),
    h11.map((r) => `\`${r.page}\` ${r.accessibility} / ${r.performance}`).join(", ") + ` (accessibility / performance, Lighthouse ${h11[0].version}, on a machine with a speed index of ${n(Math.min(...h11.map((r) => r.slowestMachineIndex)))}; 1,000 is the least Lighthouse asks for)`],
  ["H12", "Going back to the last version", "Up, back and up again; every page answers 200 each time",
    h12.steps.length === 3 && h12.steps.every((s) => s.codes.length === 4 && s.codes.every((c) => c === 200)),
    h12.steps.map((s) => `${s.what} ${s.version}: ${s.codes.join(" ")}`).join("; ")],
];
const missed = ROWS.filter((row) => !row[3]);
if (missed.length) fail(`goal not met:\n${missed.map(([id, , goal, , measured]) => `${id}: ${goal}\n   measured: ${measured}`).join("\n")}`);

const range = (values) => (Math.min(...values) === Math.max(...values) ? `${values[0]}` : `${Math.min(...values)} to ${Math.max(...values)}`);
const pairs = [
  ["The five alarms are equally loud on the same dial level", `Without a trim per alarm: ${range(h3.map((r) => r.spreadWithoutTrimsDbA))} dB(A) apart`, `With the measured trims: ${range(h3.map((r) => r.spreadDbA))} dB(A) apart`],
  ["Stop means silence, also while the sound is still fading in", `One gain for fade and Stop: the sound came back in ${sum(oneGain.map((r) => r.oneGain), "soundCameBack")} of ${sum(oneGain.map((r) => r.oneGain), "of")} presses, at up to ${max(oneGain.map((r) => r.oneGain), "loudestDbfs")} dBFS`, `Three gains in a row: it came back in ${sum(stops, "soundCameBack")} of ${sum(stops, "of")}`],
  ["The test for \"nothing goes above what you set\" notices a broken copy", `Random presses only, up to 40 in a row: ${mutants.caughtByRandomPresses} of ${mutants.mutants} noticed; ${n(mutants.randomReachedStep6WithSound)} of ${n(h2.sequences)} sequences reach step 6 with the sound on`, `Half of them start with a whole drill: ${mutants.caught} of ${mutants.mutants} noticed; ${n(h2.coverage["step 6 with sound"])} of ${n(h2.sequences)} reach it`],
];
const table = (headings, rows) => [`| ${headings.join(" | ")} |`, `|${headings.map(() => "---").join("|")}|`, ...rows.map((row) => `| ${row.join(" | ")} |`)].join("\n");
const reviews = Object.entries(review).map(([rule, nodes]) => `\`${rule}\` (${n(nodes)})`).join(", ");

writeFileSync(EVIDENCE, `# Evidence

Written by \`scripts/evidence.mjs\` from the output of the tests and the live checks. No number here was typed by hand.

- Measured at commit \`${head}\`, live as ${live[2]} on ${new Date().toISOString().slice(0, 10)} (UTC).
- ${count("unit")} unit tests and ${count("browser")} browser tests passed, none skipped.
- \`node scripts/evidence.mjs --check\` fails as soon as the code has changed since that commit. Documents, pictures and the video may change.

## Results

${table(["#", "Promise", "Goal", "Measured"], ROWS.map(([id, what, goal, , measured]) => [id, what, goal, measured]))}

## Does it keep its promise?

Each row compares the site with the simpler way of building the same thing. Both sides are measured by the tests in this repository.

${table(["Promise", "The simpler way", "Quiet Drill"], pairs)}

## What these numbers do not say

- axe-core finds only some of the problems people meet. ${reviews ? `It also marked parts it could not decide by itself: ${reviews}, counted over all ${n(sum(h4, "states"))} checks.` : "It left nothing open for a person to review."}
- The screen reader was simulated, in ${browsers(reader)}. What it said in a whole drill is in [SCREEN-READER.md](SCREEN-READER.md). People who use one have not tested the site yet, and neither have autistic students.
- H1, H7 and H11 on the live site were measured from a data center, on a machine with ${machine.cores} cores and a load of ${machine.load}. An old phone or a slow connection takes longer.
- H3 is measured inside the browser. How loud that is in the room depends on the device, which is why there is a volume check.
- H6 uses a stricter rule than WCAG: one change there and back within a second, on a quarter of the central field of view, already counts as a flash. Places that change within 0.2 s of each other are added up; someone walking by is movement. The test waits ${h6[0].betweenPressesS} s after each press, because each press may change the whole screen. The busiest moment reached ${max(h6, "largestShareOfLimit")} of that area.
- H9 and H6 need functions only Chromium has.
`);

const chosen = reader.find((r) => r.browser === "chromium") ?? reader[0];
writeFileSync(READER, `# What a simulated screen reader says

Written by \`scripts/evidence.mjs\`. The [virtual screen reader](https://github.com/guidepup/virtual-screen-reader) started at the top of the
first page, moved on item by item, and pressed Start, Next, Finish and "Make my plan" when it reached them, with the
Crowd dial one step up. This is the run in ${names[chosen.browser]}: ${chosen.phrases} phrases. It is a simulation, not a person.

Measured at commit \`${head}\`.

${chosen.spoken.map(({ where, heard }) => `## ${where}\n\n${heard.map((phrase) => `- ${phrase.replace(/([*_`<>[\]])/g, "\\$1")}`).join("\n")}`).join("\n\n")}
`);
console.log(`evidence: ${ROWS.length} of ${ROWS.length} goals met at ${head}; wrote docs/EVIDENCE.md and docs/SCREEN-READER.md`);
