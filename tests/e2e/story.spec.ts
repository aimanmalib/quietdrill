import { expect, test } from "@playwright/test";
import cogaData from "../../data/coga.json";
import sourceData from "../../data/sources.json";
import { en, fill, watch } from "./helpers";

// The story under the product and the about page (PRD 5.9).
test("five sections below the product, gone during a drill and on the screens after it", async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.locator("[data-ready]")).toBeAttached();
  const story = page.getByTestId("story");
  const s = en.story;
  await expect(story.getByRole("heading", { level: 2 })).toHaveText([s.why.title, s.plan.title, s.teachers.title, s.know.title, s.questions.title]);
  await expect(story.getByTestId("principle")).toHaveText(en.home.principle);
  const study = sourceData.sources.find((x) => x.id === "johnston-2022")!;
  await expect(story.getByText(s.different.text.split("{")[0])).toHaveText(s.different.text.replace("{johnston-2022}", study.name));
  await expect(story.getByRole("link", { name: study.name }).first()).toHaveAttribute("href", study.url);
  expect(await story.innerText(), "every {source} became a link").not.toMatch(/[{}]/);

  for (const id of Object.keys(s.questions).filter((key) => key !== "title")) {
    const answer = story.getByText(s.questions[id].a, { exact: true });
    await expect(answer).toBeHidden();
    await story.getByText(s.questions[id].q, { exact: true }).click();
    await expect(answer).toBeVisible();
  }

  await page.getByRole("button", { name: en.home.start }).click();
  await expect(page.locator("[data-drill-active]")).toBeAttached();
  await expect(story).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(story).toBeHidden();
  log.expectClean();
});

test("about: the exact privacy words, every W3C objective and every source", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByText(en.about.privacy, { exact: true })).toBeVisible();
  await expect(page.getByText(en.about.host, { exact: true })).toBeVisible();
  await expect(page.getByText(en.about.alerts, { exact: true })).toBeVisible();
  const coga = page.getByRole("table", { name: en.about.coga.title });
  await expect(coga.getByRole("rowheader")).toHaveText(cogaData.objectives.map((o) => o.name.en));
  for (const { id, gap } of cogaData.objectives) {
    const row = en.about.coga.rows[id];
    await expect(coga.getByText(fill(row.does), { exact: true })).toBeVisible();
    if (gap) await expect(coga.getByText(fill(en.about.coga.notYet, { gap: row.gap }), { exact: true })).toBeVisible();
  }
  const links = page.getByTestId("sources").getByRole("link");
  await expect(links).toHaveText(sourceData.sources.map((x) => x.name));
  expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual(sourceData.sources.map((x) => x.url));
});
