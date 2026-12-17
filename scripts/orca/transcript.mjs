// Turns what scripts/orca/run.sh printed into docs/SCREEN-READER-ORCA.md. Every phrase comes from Orca's own log.
//   node scripts/orca/transcript.mjs <run output> [tag]    tag defaults to deploy/CURRENT_TAG
// The functions are exported for tests and for scripts/evidence.mjs.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..", "..");
export const ORCA_DOC = join(root, "docs/SCREEN-READER-ORCA.md");

// Orca names the keys it hears. These are the keys run.sh presses; they are shown as keys, not as speech.
const KEYS = new Map([["tab", "Tab"], ["return", "Enter"], ["escape", "Esc"], ["F5", "F5"]]);

/** Reads the block between "=== ORCA BEGIN ===" and "=== ORCA END ===". */
export function parseRun(text) {
  const begin = text.indexOf("=== ORCA BEGIN ===");
  const end = text.indexOf("=== ORCA END ===");
  if (begin < 0 || end < begin) throw new Error("no Orca block in the run output");
  const run = { site: "", date: "", orca: "", firefox: "", sections: [] };
  for (const line of text.slice(begin, end).split("\n").slice(1)) {
    const head = line.match(/^(site|date|orca|firefox): (.*)$/);
    if (head) run[head[1]] = head[2].trim();
    else if (line.startsWith("--- ")) run.sections.push({ name: line.slice(4).trim(), said: [] });
    else {
      const said = line.match(/SPEECH OUTPUT: (['"])(.*)\1(?: \{.*\})?\s*$/);
      if (said && run.sections.length) run.sections.at(-1).said.push(said[2].replace(/\\'/g, "'"));
    }
  }
  return run;
}

const escape = (text) => text.replace(/([*_`<>[\]\\|])/g, "\\$1");
const phrase = (said) => (KEYS.has(said) ? `- *Key: ${KEYS.get(said)}*` : `- ${escape(said)}`);

/** The markdown file. `tag` is the version that was live during the run. */
export function toMarkdown(run, tag) {
  const spoken = run.sections.reduce((n, s) => n + s.said.filter((p) => !KEYS.has(p)).length, 0);
  return `# What Orca says

Written by \`scripts/orca/transcript.mjs\` from the log of a real screen reader: Orca ${run.orca}, with ${run.firefox}, on Linux,
on a throwaway machine with no screen (\`scripts/orca/run.sh\`). Only keys were pressed: Tab, Enter, Esc and F5. The run
started on the first screen, stopped one drill with Esc, then went through a whole drill, Finish and "Make my plan".
All three dials stayed at zero. Orca said ${spoken} phrases. Keys pressed are in italics.

Site: ${run.site}, version ${tag}. Run: ${run.date}.

${run.sections.map((s) => `## ${escape(s.name)}\n\n${s.said.length ? s.said.map(phrase).join("\n") : "- (nothing)"}`).join("\n\n")}
`;
}

/** Orca and Firefox versions from an existing docs/SCREEN-READER-ORCA.md, or null when there is none. */
export function readOrcaDoc(path = ORCA_DOC) {
  if (!existsSync(path)) return null;
  const found = readFileSync(path, "utf8").match(/real screen reader: Orca (\S+), with (.+?), on Linux/);
  return found ? { orca: found[1], firefox: found[2] } : null;
}

/** The line in docs/EVIDENCE.md about screen readers. `simulated` names the browsers of the simulated run. */
export function readerNote(orca, simulated) {
  const real = orca
    ? `Orca ${orca.orca}, a real screen reader, went through the live site with ${orca.firefox} on Linux; what it said is in [SCREEN-READER-ORCA.md](SCREEN-READER-ORCA.md). The other screen reader was simulated, in ${simulated}.`
    : `The screen reader was simulated, in ${simulated}.`;
  return `${real} What it said in a whole drill is in [SCREEN-READER.md](SCREEN-READER.md). People who use one have not tested the site yet, and neither have autistic students.`;
}

/** The pointer line at the top of docs/SCREEN-READER.md; empty when there is no Orca transcript. */
export function orcaLink(orca) {
  return orca ? `A real screen reader, Orca, on the live site: [SCREEN-READER-ORCA.md](SCREEN-READER-ORCA.md).\n\n` : "";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, tagArg] = process.argv.slice(2);
  if (!file) {
    console.error("usage: node scripts/orca/transcript.mjs <run output> [tag]");
    process.exit(2);
  }
  const run = parseRun(readFileSync(file, "utf8"));
  const empty = run.sections.filter((s) => !s.said.some((p) => !KEYS.has(p)));
  if (!run.sections.length || empty.length === run.sections.length) {
    console.error("orca transcript: Orca said nothing");
    process.exit(1);
  }
  const tag = tagArg ?? readFileSync(join(root, "deploy/CURRENT_TAG"), "utf8").trim();
  writeFileSync(ORCA_DOC, toMarkdown(run, tag));
  console.log(`orca transcript: ${run.sections.length} sections, wrote docs/SCREEN-READER-ORCA.md${empty.length ? `; silent: ${empty.map((s) => s.name).join(", ")}` : ""}`);
}
