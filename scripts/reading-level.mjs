// How hard the student's texts are to read: Flesch-Kincaid grade (Kincaid et al., 1975) and the longest sentence,
// from messages/en.json. `node scripts/reading-level.mjs` prints one row per part.
// Parts = what a student reads on the way from the first screen to the printed plan. The story under the product, the
// about page and the teacher page are written for adults and judges, and are not counted.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { syllable } from "syllable";

const root = join(fileURLToPath(import.meta.url), "..", "..");
export const PARTS = ["strip", "home", "dials", "alarm", "check", "drill", "link", "plan", "display"];
// What a student sees where the code fills something in.
const FILL = { name: "Quiet Drill", n: "2", total: "8", dial: "Sound", level: "Off", leader: "Your teacher", place: "the big tree", note: "Bring your coat", when: "Monday", day: "Monday", where: "" };

const texts = (node) => (typeof node === "string" ? [node] : Object.values(node).flatMap(texts));

/** The sentences in a text, each with its end mark. A label without one counts as a sentence too. */
export const sentences = (text) =>
  (text.replace(/\{(\w+)\}/g, (_, key) => FILL[key] ?? "").match(/.+?(?:[.!?]+(?=\s|$)|$)/gs) ?? []).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s));
const isFull = (sentence) => /[.!?]$/.test(sentence);
/** "Don't" and "10-second" are one word each. */
export const words = (sentence) => sentence.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];

/** Flesch-Kincaid: 0.39 x words per sentence + 11.8 x syllables per word - 15.59. */
export function grade(list) {
  const all = list.flatMap(words);
  const syllables = all.reduce((sum, word) => sum + Math.max(1, syllable(word)), 0);
  return 0.39 * (all.length / list.length) + 11.8 * (syllables / all.length) - 15.59;
}

/**
 * Two numbers per part: every text, and full sentences only. Button labels are short and easy, so they pull the first
 * number down; the second one is the stricter reading, and both have to meet the goal.
 */
export function readingLevel(messages) {
  const measure = (list) => ({ sentences: list.length, words: list.flatMap(words).length, grade: list.length ? +grade(list).toFixed(1) : null });
  const row = (part, list) => ({ part, all: measure(list), full: measure(list.filter(isFull)) });
  const lists = Object.fromEntries(PARTS.map((part) => [part, texts(messages[part]).flatMap(sentences)]));
  const everything = Object.values(lists).flat();
  const longest = everything.reduce((a, b) => (words(b).length > words(a).length ? b : a));
  return {
    ...row("whole", everything),
    parts: PARTS.map((part) => row(part, lists[part])),
    longest,
    longestWords: words(longest).length,
    tooLong: (max) => everything.filter((s) => words(s).length > max),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = readingLevel(JSON.parse(readFileSync(join(root, "messages/en.json"), "utf8")));
  console.table([...result.parts, result].map(({ part, all, full }) => ({ part, words: all.words, grade: all.grade, "full sentences": full.sentences, "their grade": full.grade })));
  console.log(`longest sentence ${result.longestWords} words: ${result.longest}`);
}
