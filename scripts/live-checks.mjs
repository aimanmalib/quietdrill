// Measures the live site: the way to the first step (H1), privacy (H7), Lighthouse (H11) and, with --deploy, a deploy
// with a rollback in between (H12). Prints `H1 {…}` lines for scripts/evidence.mjs.
//   node scripts/live-checks.mjs                  measure what is live now
//   node scripts/live-checks.mjs --deploy v1.2.3  put this commit live, roll back, put it live again, then measure
//   node scripts/live-checks.mjs --deploy v1.2.3 --deploy-only   leave measuring to another machine, with the first form
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { cpus, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const { url } = JSON.parse(readFileSync(join(root, "kit.config.json"), "utf8"));
const PAGES = ["/", "/plan", "/teacher", "/about"];
const record = (id, result) => console.log(`${id} ${JSON.stringify(result)}`);
const run = (command, args, env = {}) => {
  const { status } = spawnSync(command, args, { cwd: root, stdio: "inherit", env: { ...process.env, ...env } });
  if (status !== 0) throw new Error(`${command} ${args.join(" ")} ended with ${status}`);
};
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const currentTag = () => readFileSync(join(root, "deploy/CURRENT_TAG"), "utf8").trim();

/** Every page answers 200, asked again for a while because the proxy needs a moment after a switch. */
async function answers() {
  const codes = {};
  for (const page of PAGES) {
    for (let tries = 0; tries < 6; tries++) {
      codes[page] = await fetch(url + page, { redirect: "manual" }).then((r) => r.status, () => 0);
      if (codes[page] === 200) break;
      await new Promise((done) => setTimeout(done, 10_000));
    }
  }
  return codes;
}

const deployAt = process.argv.indexOf("--deploy");
if (deployAt > 0) {
  const tag = process.argv[deployAt + 1];
  if (!/^v\d+\.\d+\.\d+$/.test(tag ?? "")) throw new Error("--deploy needs a version like v1.2.3");
  if (git("status", "--porcelain")) throw new Error("commit first: what goes live has to be one commit");
  const steps = [];
  for (const [what, args] of [["up", [tag]], ["back", ["--rollback"]], ["up again", [tag]]]) {
    run("bash", ["deploy/deploy.sh", ...args]);
    steps.push({ what, version: currentTag(), codes: Object.values(await answers()) });
  }
  record("H12", { steps });
  console.log(`live: commit ${git("rev-parse", "HEAD")}, version ${currentTag()}`);
} else if (existsSync(join(root, "deploy/CURRENT_TAG"))) {
  console.log(`live: version ${currentTag()}, not deployed by this run`);
}

// The times and scores below depend on the machine that measures, so it has to be one with nothing else to do.
if (!process.argv.includes("--deploy-only")) {
  record("MACHINE", { cores: cpus().length, load: +loadavg()[0].toFixed(1) });
  run("npx", ["playwright", "test", "judge", "privacy"], { E2E_BASE: url });
  run(process.execPath, ["scripts/lighthouse.mjs"]);
}
