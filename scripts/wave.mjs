// WAVE results for the live site, through the official WAVE API only (the WebAIM terms allow automated use of the API,
// and not of the WAVE report page or the browser extension).
//   node scripts/wave.mjs                   one run, report type 1 (1 credit a page)
//   node scripts/wave.mjs --reporttype 4    report type 4 (3 credits a page)
//   node scripts/wave.mjs --dry-run         print the pages, send nothing
// The key comes from WAVE_API_KEY, or else from .env.wave at the root (the bare key, or a WAVE_API_KEY= line).
// No key: nothing is sent and the script exits 0. A clean run is added to docs/WAVE.json; any failed page = nothing written.
// The key is never printed, logged or written.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
export const API = "https://wave.webaim.org/api/request";
export const PAGES = ["/", "/plan", "/teacher", "/about"];
const OUT = "docs/WAVE.json";

/** The key in a .env.wave file: the bare key on one line, or a WAVE_API_KEY= line. */
export function parseKeyFile(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith("#"));
  const named = lines.find((line) => line.startsWith("WAVE_API_KEY="));
  const key = named ? named.slice("WAVE_API_KEY=".length).trim().replace(/^(["'])(.*)\1$/, "$2") : lines.length === 1 ? lines[0] : "";
  return key || null;
}

export const readKey = ({ env, file }) => env.WAVE_API_KEY?.trim() || (file == null ? null : parseKeyFile(file));

export function requestUrl(key, site, path, reporttype) {
  const url = new URL(API);
  url.search = new URLSearchParams({ key, url: `${site}${path}`, reporttype: String(reporttype) }).toString();
  return url.href;
}

export const summarize = (path, body) => ({
  path,
  errors: body.categories.error.count,
  contrast: body.categories.contrast.count,
  alerts: body.categories.alert.count,
});

const readIf = (file) => (existsSync(file) ? readFileSync(file, "utf8") : null);

export async function run({ argv, env, root = ROOT, site, fetch = globalThis.fetch, out = console.log, err = console.error, now = () => new Date() }) {
  const at = argv.indexOf("--reporttype");
  const reporttype = at === -1 ? 1 : Number(argv[at + 1]);
  if (![1, 2, 3, 4].includes(reporttype)) {
    err("WAVE: --reporttype must be 1, 2, 3 or 4");
    return 2;
  }
  site ??= JSON.parse(readFileSync(join(root, "kit.config.json"), "utf8")).url;
  if (argv.includes("--dry-run")) {
    for (const path of PAGES) out(`${site}${path}`);
    return 0;
  }
  const key = readKey({ env, file: readIf(join(root, ".env.wave")) });
  if (!key) {
    out("WAVE: no key, nothing sent");
    return 0;
  }

  const pages = [];
  let credits = null;
  for (const path of PAGES) {
    let response;
    let body;
    try {
      response = await fetch(requestUrl(key, site, path, reporttype));
      body = response.status === 200 ? await response.json() : null;
    } catch {
      err(`WAVE: ${path}: request failed; nothing written`);
      return 1;
    }
    if (response.status !== 200 || body?.status?.success !== true) {
      err(`WAVE: ${path}: HTTP ${response.status}, success ${body?.status?.success ?? "missing"}; nothing written`);
      return 1;
    }
    pages.push(summarize(path, body));
    credits = body.statistics?.creditsremaining ?? null;
    out(`WAVE: ${path}: ${pages.at(-1).errors} errors, ${pages.at(-1).contrast} contrast errors, ${pages.at(-1).alerts} alerts`);
  }

  const tag = readIf(join(root, "deploy/CURRENT_TAG"))?.trim() || "unknown";
  const file = join(root, OUT);
  const saved = JSON.parse(readIf(file) ?? '{"tool":"WAVE API","runs":[]}');
  saved.runs.push({ at: now().toISOString(), reporttype, site, tag, pages, creditsremaining: credits });
  writeFileSync(`${file}.tmp`, `${JSON.stringify(saved, null, 2)}\n`);
  renameSync(`${file}.tmp`, file);
  out(`WAVE: run added to ${OUT} (${credits} credits left)`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run({ argv: process.argv.slice(2), env: process.env });
}
