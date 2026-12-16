// The documents tell a person with a new machine which browsers to install before `npm run e2e`. A browser that is
// missing there makes every one of its tests fail, so each install line has to name what playwright.config.ts uses.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { devices } from "@playwright/test";
import { root } from "./support/data.mjs";

const read = (file) => readFileSync(join(root, file), "utf8");
const config = read("playwright.config.ts");
const used = [...config.matchAll(/devices\["([^"]+)"\]/g)].map(([, device]) => devices[device].defaultBrowserType);
const browsers = [...new Set(used)].sort();

test("every project in playwright.config.ts names a device, so its browser is known", () => {
  assert.ok(used.length > 0);
  assert.equal(used.length, [...config.matchAll(/\{ name: "/g)].length);
});

for (const file of ["README.md", "README.ms.md", "CONTRIBUTING.md", "scripts/gerbang-ujian.sh"]) {
  test(`${file} installs every browser the tests use`, () => {
    const lines = [...read(file).matchAll(/playwright install((?: [a-z-]+)*)/g)];
    assert.ok(lines.length > 0, "no `playwright install` line");
    for (const [line, words] of lines) {
      assert.deepEqual(words.split(" ").filter((word) => word && !word.startsWith("--")).sort(), browsers, line);
    }
  });
}
