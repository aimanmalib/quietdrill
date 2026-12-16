import { expect, test } from "@playwright/test";
import { en, fill, ms, watch } from "./helpers";

const TITLES = [
  ["/", "home"],
  ["/plan", "plan"],
  ["/teacher", "teacher"],
  ["/about", "about"],
] as const;

test("every page answers 200, names itself and carries the practice strip", async ({ page }) => {
  const log = watch(page);
  for (const [path, section] of TITLES) {
    const response = await page.goto(path);
    expect(response!.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(en[section].title));
    await expect(page.getByTestId("practice-strip")).toHaveText(en.strip.text);
    const canonical = await page.locator("link[rel=canonical]").getAttribute("href");
    expect(new URL(canonical!).pathname, "canonical points at the page itself").toBe(path);
  }
  log.expectClean();
});

test("the home page shows three dials at zero and leads to the plan and the teacher page", async ({ page }) => {
  await page.goto("/");
  for (const id of ["sound", "surprise", "crowd"] as const) {
    await expect(page.getByTestId(`dial-${id}`).getByRole("slider")).toHaveValue("0");
  }
  await page.locator("main").getByRole("link", { name: en.home.planLink }).click();
  await expect(page).toHaveURL(/\/plan$/);
  await page.goto("/");
  await page.locator("main").getByRole("link", { name: en.home.teacherLink }).click();
  await expect(page).toHaveURL(/\/teacher$/);
});

test("the starter's extra pages are gone: /try forwards to the drill, /stage does not exist", async ({ page, request }) => {
  await page.goto("/try");
  expect(new URL(page.url()).pathname).toBe("/");
  expect((await request.get("/stage")).status()).toBe(404);
});

test("pages only allow this site: content policy and no-transform on every page", async ({ request }) => {
  for (const [path] of TITLES) {
    const headers = (await request.get(path)).headers();
    const policy = Object.fromEntries(
      headers["content-security-policy"].split("; ").map((rule) => [rule.split(" ")[0], rule.split(" ").slice(1).join(" ")]),
    );
    expect(policy, path).toEqual({
      "default-src": "'self'",
      "connect-src": "'self'",
      "script-src": "'self' 'unsafe-inline'",
      "style-src": "'self' 'unsafe-inline'",
      "img-src": "'self' data:",
      "font-src": "'self'",
      "media-src": "'self'",
      "object-src": "'none'",
      "base-uri": "'none'",
      "form-action": "'none'",
      "frame-ancestors": "'none'",
    });
    expect(headers["cache-control"]).toContain("no-transform");
  }
});

test("language: the toggle switches every page and the choice survives a reload", async ({ page, context }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(await context.cookies(), "no cookie before the visitor changes the language").toEqual([]);
  await page.getByRole("button", { name: "BM" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.home.title);
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(ms.about.title));
  await page.getByRole("button", { name: "EN" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(en.about.title));
  expect((await context.cookies()).map((c) => c.name)).toEqual(["lang"]);
  log.expectClean();
});
