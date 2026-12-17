// The WAVE API script: no key means no request, the key never leaves the process, and only a clean run is written.
// The numbers in the fake API answers below are made up for the test; they are not results for any page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PAGES, parseKeyFile, readKey, requestUrl, run, summarize } from "../scripts/wave.mjs";

const KEY = "fake-key-abc123";
const SITE = "https://example.test";

function answer(errors, contrast, alerts, credits, success = true) {
  return {
    status: { success, httpstatuscode: 200 },
    statistics: { creditsremaining: credits },
    categories: { error: { count: errors }, contrast: { count: contrast }, alert: { count: alerts }, feature: { count: 9 } },
  };
}

function setup(t, { keyFile, tag = "v9.9.9" } = {}) {
  const root = mkdtempSync(join(tmpdir(), "wave-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "deploy"));
  mkdirSync(join(root, "docs"));
  if (tag) writeFileSync(join(root, "deploy/CURRENT_TAG"), `${tag}\n`);
  if (keyFile !== undefined) writeFileSync(join(root, ".env.wave"), keyFile);
  const said = [];
  const io = { out: (line) => said.push(line), err: (line) => said.push(line) };
  return { root, said, io };
}

const noFetch = () => assert.fail("fetch must not be called");

test("the key comes from the environment first, then from .env.wave in either form", () => {
  assert.equal(parseKeyFile(`${KEY}\n`), KEY);
  assert.equal(parseKeyFile(`# my key\nWAVE_API_KEY=${KEY}\n`), KEY);
  assert.equal(parseKeyFile(`WAVE_API_KEY="${KEY}"`), KEY);
  assert.equal(parseKeyFile("\n  \n"), null);
  assert.equal(readKey({ env: { WAVE_API_KEY: "from-env" }, file: `${KEY}\n` }), "from-env");
  assert.equal(readKey({ env: {}, file: `WAVE_API_KEY=${KEY}` }), KEY);
  assert.equal(readKey({ env: {}, file: null }), null);
});

test("no key: says so, sends nothing, writes nothing, exits 0", async (t) => {
  const { root, said, io } = setup(t);
  const rc = await run({ argv: [], env: {}, root, site: SITE, fetch: noFetch, ...io });
  assert.equal(rc, 0);
  assert.deepEqual(said, ["WAVE: no key, nothing sent"]);
  assert.equal(existsSync(join(root, "docs/WAVE.json")), false);
});

test("--dry-run prints the pages only and sends nothing, even with a key", async (t) => {
  const { root, said, io } = setup(t, { keyFile: KEY });
  const rc = await run({ argv: ["--dry-run"], env: {}, root, site: SITE, fetch: noFetch, ...io });
  assert.equal(rc, 0);
  assert.deepEqual(said, PAGES.map((path) => `${SITE}${path}`));
});

test("the request goes to the official API only, with the asked report type", () => {
  const url = new URL(requestUrl(KEY, SITE, "/plan", 4));
  assert.equal(`${url.origin}${url.pathname}`, "https://wave.webaim.org/api/request");
  assert.equal(url.searchParams.get("url"), `${SITE}/plan`);
  assert.equal(url.searchParams.get("reporttype"), "4");
  assert.equal(url.searchParams.get("key"), KEY);
});

test("an API answer is summed up as errors, contrast errors and alerts", () => {
  assert.deepEqual(summarize("/", answer(2, 3, 5, 88)), { path: "/", errors: 2, contrast: 3, alerts: 5 });
});

test("a clean run is added to docs/WAVE.json, and the key is in no file and no line printed", async (t) => {
  const { root, said, io } = setup(t, { keyFile: `WAVE_API_KEY=${KEY}\n` });
  const asked = [];
  let credits = 100;
  const fetch = async (url) => {
    asked.push(new URL(url).searchParams.get("url"));
    credits -= 3;
    return { status: 200, json: async () => answer(1, 0, 4, credits) };
  };
  const at = () => new Date("2030-01-02T03:04:05Z");
  assert.equal(await run({ argv: ["--reporttype", "4"], env: {}, root, site: SITE, fetch, now: at, ...io }), 0);
  assert.equal(await run({ argv: [], env: {}, root, site: SITE, fetch, now: at, ...io }), 0);
  assert.deepEqual(asked, [...PAGES, ...PAGES].map((path) => `${SITE}${path}`));
  const text = readFileSync(join(root, "docs/WAVE.json"), "utf8");
  const saved = JSON.parse(text);
  assert.equal(saved.tool, "WAVE API");
  assert.equal(saved.runs.length, 2);
  assert.deepEqual(saved.runs.map((r) => r.reporttype), [4, 1]);
  assert.deepEqual(saved.runs[0], {
    at: "2030-01-02T03:04:05.000Z", reporttype: 4, site: SITE, tag: "v9.9.9",
    pages: PAGES.map((path) => ({ path, errors: 1, contrast: 0, alerts: 4 })), creditsremaining: 88,
  });
  assert.equal(saved.runs[1].creditsremaining, 76);
  assert.ok(!text.includes(KEY));
  assert.ok(!said.join("\n").includes(KEY));
});

test("an unsuccessful answer or an HTTP error writes nothing and exits 1, without the key in the message", async (t) => {
  for (const reply of [
    { status: 200, json: async () => answer(0, 0, 0, 50, false) },
    { status: 401, json: async () => ({}) },
  ]) {
    const { root, said, io } = setup(t, { keyFile: KEY });
    const rc = await run({ argv: [], env: {}, root, site: SITE, fetch: async () => reply, ...io });
    assert.equal(rc, 1);
    assert.equal(existsSync(join(root, "docs/WAVE.json")), false);
    assert.ok(said.length > 0);
    assert.ok(!said.join("\n").includes(KEY));
  }
});

test("a failed connection writes nothing and does not print the request address", async (t) => {
  const { root, said, io } = setup(t, { keyFile: KEY });
  const fetch = async (url) => { throw new TypeError(`fetch failed for ${url}`); };
  assert.equal(await run({ argv: [], env: {}, root, site: SITE, fetch, ...io }), 1);
  assert.equal(existsSync(join(root, "docs/WAVE.json")), false);
  assert.ok(!said.join("\n").includes(KEY));
});

test("only report types 1 to 4 are accepted", async (t) => {
  const { root, io } = setup(t, { keyFile: KEY });
  assert.equal(await run({ argv: ["--reporttype", "7"], env: {}, root, site: SITE, fetch: noFetch, ...io }), 2);
});
