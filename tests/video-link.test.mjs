// The first lines of each README link the demo video and its transcript, and give the length of the video. The length
// is read from video/JANA.json (written when the film is made), so a new cut with a new length turns this test red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./support/data.mjs";

const read = (file) => readFileSync(join(root, file), "utf8");
const seconds = Math.round(JSON.parse(read("video/JANA.json")).ukur.tempoh_video);

test("the video and its transcript are in the repository", () => {
  assert.ok(existsSync(join(root, "video/demo.mp4")));
  assert.ok(existsSync(join(root, "docs/VIDEO-TRANSCRIPT.md")));
  assert.ok(seconds >= 60 && seconds <= 300, `${seconds} s is outside the 1 to 5 minutes the rules ask for`);
});

for (const file of ["README.md", "README.ms.md"]) {
  test(`${file} links the video with its length in the first 25 lines`, () => {
    const head = read(file).split("\n").slice(0, 25).join("\n");
    const link = head.match(/<a href="video\/demo\.mp4">▶︎ [^<]*?, (\d+) s<\/a>/);
    assert.ok(link, "no ▶︎ link to video/demo.mp4");
    assert.equal(Number(link[1]), seconds);
    assert.match(head, /href="docs\/VIDEO-TRANSCRIPT\.md"/);
  });
}
