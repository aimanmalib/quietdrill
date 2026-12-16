// The card "What we measured": five numbers read from docs/EVIDENCE.md, never typed by hand.
// Used by the video (video/facts.mjs) and by the gallery picture 7 (scripts/capture.mjs), so both say the same.
// The title and the source line are text, kept with the film's other texts in video/filem.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(fileURLToPath(import.meta.url), "..", "..");

/** The card lines from the text of docs/EVIDENCE.md. Throws when a row no longer says what the card needs. */
export function measuredCard(evidence) {
  const row = (id) => {
    const line = evidence.split("\n").find((l) => l.startsWith(`| ${id} |`));
    if (!line) throw new Error(`docs/EVIDENCE.md has no row ${id}`);
    return line.split("|").at(-2);
  };
  const number = (id, pattern) => {
    const found = row(id).match(pattern);
    if (!found) throw new Error(`docs/EVIDENCE.md ${id} no longer says ${pattern}`);
    return found[1];
  };
  const scores = [...row("H11").matchAll(/(\d+) \/ \d+/g)].map((m) => m[1]);
  const pages = [...row("H9").matchAll(/(?:A4|Letter): (\d+)/g)].map((m) => m[1]);
  if (scores.length !== 4 || new Set(scores).size !== 1 || pages.length !== 4 || new Set(pages).size !== 1) throw new Error("H9 or H11 is not one number any more");
  return {
    card_1: `${number("H4", /^ (\d+) violations in/)} accessibility violations in ${number("H4", /in (\d+) checks/)} automated checks`,
    card_1_note: "axe-core, WCAG 2.2 A and AA",
    card_2: `Lighthouse accessibility ${scores[0]} on all four pages`,
    card_3: `${number("H2", /^ (\d+) broken/)} of ${number("H2", /broken in ([\d,]+)/)} generated button sequences went above the chosen level`,
    card_4: `5 alarm sounds within ${number("H3", /differ by ([\d.]+) dB/)} dB(A) of each other`,
    card_4_note: number("H3", /in (Chromium, Firefox and WebKit)/),
    card_5: `The plan prints on exactly ${pages[0]} page`,
  };
}

/** The card as it stands at this commit: title, lines (with their notes) and the source line. */
export function currentCard() {
  const read = (path) => readFileSync(join(root, path), "utf8");
  const card = measuredCard(read("docs/EVIDENCE.md"));
  const { teks } = JSON.parse(read("video/filem.json"));
  const lines = [1, 2, 3, 4, 5].map((n) => ({ text: card[`card_${n}`], note: card[`card_${n}_note`] ?? "" }));
  return { card, title: teks.card_title, source: teks.card_source, lines };
}
