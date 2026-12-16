// H8: the student's texts are easy to read.
import { test } from "node:test";
import assert from "node:assert/strict";
import { grade, readingLevel, sentences, words } from "../scripts/reading-level.mjs";
import { json } from "./support/data.mjs";

const GRADE_MAX = 3;
const WORDS_MAX = 15;

test("the ruler reads a known text right", () => {
  assert.deepEqual(sentences("Walk, don't run. You can cover your ears"), ["Walk, don't run.", "You can cover your ears"]);
  assert.deepEqual(words("Walk, don't run."), ["Walk", "don't", "run"]);
  // 6 words, 6 syllables, 1 sentence: 0.39 x 6 + 11.8 x 1 - 15.59.
  assert.ok(Math.abs(grade(["The cat sat on the mat."]) - -1.45) < 0.01);
  // Four long words give a high grade.
  assert.ok(grade(["Organizational responsibility necessitates deliberation."]) > 20);
});

test(`H8: grade ${GRADE_MAX} or lower in every part, and no sentence over ${WORDS_MAX} words`, (t) => {
  const { all, full, parts, longest, longestWords, tooLong } = readingLevel(json("messages/en.json"));
  const hardest = parts.filter((p) => p.full.grade !== null).reduce((a, b) => (b.full.grade > a.full.grade ? b : a));
  t.diagnostic(`H8 ${JSON.stringify({ grade: all.grade, fullSentencesGrade: full.grade, hardestPart: hardest.part, hardestGrade: hardest.full.grade, words: all.words, sentences: all.sentences, longestWords, longest })}`);
  assert.deepEqual(tooLong(WORDS_MAX), []);
  for (const { part, all, full } of parts) {
    assert.ok(all.grade <= GRADE_MAX, `${part}: grade ${all.grade}`);
    assert.ok(full.grade === null || full.grade <= GRADE_MAX, `${part}: full sentences grade ${full.grade}`);
  }
});
