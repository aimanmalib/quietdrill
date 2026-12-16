import { expect, test, type Page, type Request } from "@playwright/test";
import displayData from "../../data/display.json";
import { en, ms, record } from "./helpers";

// H7, the privacy sentence measured: 12 marked texts go into every field and into a teacher's link. None may show up in
// a request, in storage or in a cookie; no other host is called, nothing but GET is sent, and the only cookie is `lang`.
// Also runs against the live site: E2E_BASE=https://… npx playwright test privacy
const MARKS = Array.from({ length: 12 }, (_, i) => `Zq${i}é/+?&x${(i * 7919 + 104729).toString(36)}`);

/** Every form a mark could travel in: as typed, URL-encoded, and base64 or base64url at each of its three offsets. */
function forms(mark: string) {
  const bytes = Buffer.from(mark, "utf8");
  const all = [mark, encodeURI(mark), encodeURIComponent(mark), new URLSearchParams({ m: mark }).toString().slice(2), JSON.stringify(mark).slice(1, -1)];
  for (const pad of [0, 1, 2]) {
    const text = Buffer.concat([Buffer.alloc(pad), bytes]).toString("base64").replace(/=+$/, "");
    // Letters at both ends also depend on the bytes next to the mark: leave them out.
    const core = text.slice(pad ? pad + 1 : 0, (pad + bytes.length) % 3 ? -1 : undefined);
    all.push(core, core.replaceAll("+", "-").replaceAll("/", "_"));
  }
  return all;
}
const FORMS = MARKS.flatMap((mark) => forms(mark).map((form) => ({ mark, form: form.toLowerCase() })));
const found = (text: string) => [...new Set(FORMS.filter(({ form }) => text.toLowerCase().includes(form)).map(({ mark }) => mark))];

const encodeLink = (setup: object) => Buffer.from(JSON.stringify(setup), "utf8").toString("base64url");

const stored = (page: Page) =>
  page.evaluate(async () => ({
    local: { ...localStorage },
    session: { ...sessionStorage },
    databases: (await indexedDB.databases?.())?.map((d) => d.name) ?? [],
    caches: "caches" in window ? await caches.keys() : [],
    workers: "serviceWorker" in navigator ? (await navigator.serviceWorker.getRegistrations()).length : 0,
  }));

test("the search itself finds a mark in every form it could travel in", () => {
  for (const [i, mark] of MARKS.entries()) {
    const query = new URLSearchParams({ q: mark }).toString();
    for (const text of [mark, encodeURIComponent(mark), query, JSON.stringify({ note: mark })]) expect(found(text)).toContain(mark);
    for (const before of ["", "a", "ab"]) expect(found(encodeLink({ [`k${before}`]: mark, after: i }))).toContain(mark);
  }
  expect(found("a page without any of them")).toEqual([]);
});

test("H7: nothing typed is sent or stored, no other host, only GET, one cookie", async ({ page, context, baseURL, browserName }) => {
  const requests: Request[] = [];
  context.on("request", (r) => requests.push(r));
  const type = async (id: string, text: string) => {
    await page.getByTestId(id).fill(text);
    await expect(page.getByTestId(id), `${id} keeps the whole mark`).toHaveValue(text);
  };

  // A teacher types three marks and opens the link as a student.
  await page.goto("/teacher");
  await type("setup-meet-at", MARKS[0]);
  await type("setup-leader", MARKS[1]);
  await type("setup-note", MARKS[2]);
  const link = await page.getByTestId("setup-link").inputValue();
  expect(found(link), "the link is where the setup lives").toEqual(MARKS.slice(0, 3));
  await page.getByRole("link", { name: en.teacher.open }).click();
  await expect(page.getByTestId("link-note")).toContainText(MARKS[2]);

  // Another link, opened from a message, with an unknown key in it.
  await page.goto("about:blank");
  await page.goto(`/#s=${encodeLink({ v: 1, m: MARKS[3], l: MARKS[4], n: MARKS[5], extra: MARKS[6] })}`);
  await expect(page.getByTestId("link-note")).toContainText(MARKS[5]);

  // A drill, the language, the display, then the plan with every field filled in.
  await page.getByRole("button", { name: en.home.start }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: en.drill.plan }).click();
  await expect(page.getByTestId("plan-meet-at")).toHaveValue(MARKS[3]);
  for (const [i, id] of ["plan-name", "plan-helps-other", "plan-walk-with", "plan-meet-at", "plan-signal-other"].entries()) await type(id, MARKS[7 + i]);
  await page.getByRole("button", { name: "BM" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.plan.title);
  await page.getByRole("button", { name: ms.nav.display, exact: true }).click();
  await page.getByTestId("display-panel").getByText(ms.display.theme.dim, { exact: true }).click();
  await page.locator("footer").getByRole("link", { name: ms.nav.about }).click();
  await expect(page).toHaveURL(/\/about/);
  const left = await stored(page);
  await page.reload({ waitUntil: "networkidle" });

  // What a browser sends: the address without its # part (RFC 9110, 4.2.5), the headers and the body.
  const host = new URL(baseURL!).host;
  const problems: string[] = [];
  for (const r of requests) {
    const url = new URL(r.url());
    if (!url.protocol.startsWith("http")) continue;
    url.hash = "";
    if (url.host !== host) problems.push(`other host: ${url.host}`);
    if (r.method() !== "GET") problems.push(`${r.method()} ${url}`);
    const sent = [url.href, JSON.stringify(await r.allHeaders().catch(() => r.headers())), r.postData() ?? ""].join("\n");
    for (const mark of found(sent)) problems.push(`${mark} in ${url}`);
  }
  const cookies = await context.cookies();
  const inStorage = found(JSON.stringify([left, cookies]));
  const count = (pattern: RegExp) => problems.filter((p) => pattern.test(p)).length;
  record("H7", {
    browser: browserName, live: Boolean(process.env.E2E_BASE), marks: MARKS.length, requests: requests.length,
    otherHosts: count(/^other host/), notGet: count(/^(?!GET)[A-Z]+ /), marksSent: count(/ in https?:/), marksStored: inStorage.length, cookies: cookies.map((c) => c.name),
  });
  expect(requests.length).toBeGreaterThan(20);
  expect(problems).toEqual([]);

  expect(left).toEqual({ local: { [displayData.storageKey]: expect.any(String) }, session: {}, databases: [], caches: [], workers: 0 });
  expect(cookies.map((c) => c.name)).toEqual(["lang"]);
  expect(inStorage).toEqual([]);
});

// A page that does not exist is still a page: the same headers as the others, so the CDN in front cannot inject a
// script into it (`no-transform`), and it calls no other host and logs no error besides its own 404.
test("H7: a page that does not exist keeps the page headers and calls no other host", async ({ page, baseURL }) => {
  const host = new URL(baseURL!).host;
  const path = `/no-such-page-${Date.now().toString(36)}`;
  const otherHosts: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => r.url().startsWith("http") && new URL(r.url()).host !== host && otherHosts.push(r.url()));
  // The browser reports the 404 of the page itself as a failed load; anything else is a real error.
  page.on("console", (m) => m.type() === "error" && !/status of 404/.test(m.text()) && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));

  const response = await page.goto(path, { waitUntil: "networkidle" });
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.notFound.title);
  const headers = response!.headers();
  expect(headers["cache-control"]).toContain("no-transform");
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("no-referrer");
  expect(otherHosts).toEqual([]);
  expect(errors).toEqual([]);
});
