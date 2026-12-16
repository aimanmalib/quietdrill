// Lighthouse on the live site (H11): four pages, mobile, three runs each. Prints `H11 {…}` lines for scripts/evidence.mjs.
// The performance score depends on the speed of the machine that measures, so that speed is printed as well. Lighthouse
// itself calls a machine too slow below an index of 1000; evidence.mjs does not accept a result from one.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const { url } = JSON.parse(readFileSync(join(fileURLToPath(import.meta.url), "../../kit.config.json"), "utf8"));
const PAGES = ["/", "/plan", "/teacher", "/about"];
const LIGHTHOUSE = "lighthouse@13.8.0"; // run with npx, not installed: it would double the size of node_modules
const RUNS = 3;
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

const dir = mkdtempSync(join(tmpdir(), "quietdrill-lighthouse-"));
try {
  for (const page of PAGES) {
    const reports = Array.from({ length: RUNS }, (_, i) => {
      const out = join(dir, `${i}.json`);
      const args = ["--yes", LIGHTHOUSE, url + page, "--quiet", "--only-categories=performance,accessibility", "--output=json", `--output-path=${out}`, "--chrome-flags=--headless=new --no-sandbox"];
      const { status } = spawnSync("npx", args, { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, CHROME_PATH: chromium.executablePath() } });
      if (status !== 0) throw new Error(`Lighthouse ended with ${status} on ${page}`);
      return JSON.parse(readFileSync(out, "utf8"));
    });
    const score = (category) => reports.map((r) => Math.round(r.categories[category].score * 100));
    console.log(`H11 ${JSON.stringify({
      page,
      version: reports[0].lighthouseVersion,
      accessibility: Math.min(...score("accessibility")),
      performance: median(score("performance")),
      performanceRuns: score("performance"),
      slowestMachineIndex: Math.round(Math.min(...reports.map((r) => r.environment.benchmarkIndex))),
    })}`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
