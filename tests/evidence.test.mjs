// `node scripts/evidence.mjs --check` is a command the README gives to judges. It has to say "old" when the product
// changed, and only then. Each case is one commit on top of the measured one, in a small repository of its own.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { root } from "./support/data.mjs";

// Inside a git hook, GIT_DIR and friends point at the real repository.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));
const dir = mkdtempSync(join(tmpdir(), "quietdrill-evidence-"));
after(() => rmSync(dir, { recursive: true, force: true }));

const git = (...args) =>
  execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", ...args], { cwd: dir, env, encoding: "utf8" }).trim();
const write = (file, text) => {
  mkdirSync(dirname(join(dir, file)), { recursive: true });
  writeFileSync(join(dir, file), text);
};
const commit = (message) => {
  git("add", "-A");
  git("commit", "-q", "-m", message);
  return git("rev-parse", "HEAD");
};

git("init", "-q");
mkdirSync(join(dir, "scripts"));
cpSync(join(root, "scripts/evidence.mjs"), join(dir, "scripts/evidence.mjs"));
cpSync(join(root, "scripts/orca"), join(dir, "scripts/orca"), { recursive: true });
const measured = commit("measured");
write("docs/EVIDENCE.md", `- Measured at commit \`${measured}\`\n`);
const start = commit("evidence");

function checkAfterChanging(file) {
  git("reset", "-q", "--hard", start);
  write(file, "changed\n");
  commit(file);
  const { status, stderr } = spawnSync(process.execPath, ["scripts/evidence.mjs", "--check"], { cwd: dir, env, encoding: "utf8" });
  return { status, stderr };
}

for (const file of ["JUDGE.md", "README.md", "README.ms.md", "docs/images/1-start.png", "brand/logo.svg", "video/script.json", ".github/workflows/ci.yml", ".pagar/baseline.json", "scripts/capture.mjs"]) {
  test(`the evidence still holds when only ${file} changed`, () => {
    const { status, stderr } = checkAfterChanging(file);
    assert.equal(status, 0, stderr);
  });
}

for (const file of ["app/page.tsx", "lib/drill/machine.mjs", "data/drill.json", "messages/en.json", "public/og.png", "tests/static.test.mjs", "scripts/lighthouse.mjs", "deploy/compose.yml", "app/notes.md", "package.json"]) {
  test(`the evidence is old when ${file} changed`, () => {
    const { status, stderr } = checkAfterChanging(file);
    assert.equal(status, 1);
    assert.ok(stderr.includes(`but the code has changed since:\n${file}`), stderr);
  });
}
