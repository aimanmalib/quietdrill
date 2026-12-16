import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import drillData from "../../data/drill.json";
import { en, fill, openDrill, phase, record } from "./helpers";

// What a screen reader is given. First the accessibility tree of each step, then a simulated screen reader that walks
// the pages item by item and presses what it lands on. A simulation is not a person: /about says so.
const STEPS = drillData.steps.map((s) => s.id);
const SIMULATOR = createRequire(__filename).resolve("@guidepup/virtual-screen-reader/browser.js");
const FAR = 400;

test("each step gives its number, heading, text and buttons, in that order", async ({ page }) => {
  await openDrill(page, { crowd: 1 });
  await page.getByRole("button", { name: en.home.start }).click();
  for (const [i, id] of STEPS.entries()) {
    const last = i === STEPS.length - 1;
    await expect(page.getByTestId("drill-step")).toHaveAttribute("data-step", String(i + 1));
    const tree = await page.locator("section[data-phase]").ariaSnapshot();
    const wanted = [
      fill(en.drill.stepOf, { n: i + 1, total: STEPS.length }),
      `heading "${en.drill.steps[id].title}" [level=2]`,
      en.drill.steps[id].body,
      `button "${last ? en.drill.finish : en.drill.next}"`,
      `button "${en.drill.stop}"`,
      `button "${en.drill.back}"`,
    ];
    let from = 0;
    for (const text of wanted) {
      const at = tree.indexOf(text, from);
      expect(at, `step ${i + 1}: "${text}" comes next in\n${tree}`).toBeGreaterThanOrEqual(from);
      from = at + text.length;
    }
    await page.getByRole("button", { name: last ? en.drill.finish : en.drill.next, exact: true }).click();
  }
});

type Reader = {
  start: (o: { container: Node }) => Promise<void>;
  stop: () => Promise<void>;
  next: () => Promise<void>;
  act: () => Promise<void>;
  lastSpokenPhrase: () => Promise<string>;
  spokenPhraseLog: () => Promise<string[]>;
};
declare global {
  interface Window { reader: Reader }
}

test("a simulated screen reader goes through the whole drill and reaches the plan", async ({ page, browserName }) => {
  await page.route("**/__reader.js", (route) => route.fulfill({ contentType: "text/javascript", body: readFileSync(SIMULATOR, "utf8") }));
  await openDrill(page, { crowd: 1 });
  await page.evaluate(async () => {
    const file = "/__reader.js";
    window.reader = (await import(file)).virtual;
    await window.reader.start({ container: document.body });
  });
  const spoken: { where: string; heard: string[] }[] = [];
  /** Reads on, item by item, until it lands on `target`; then presses it, or stops there. */
  const readTo = async (where: string, target: string, press = true) => {
    const heard = await page.evaluate(
      async ([target, far, press]) => {
        const { reader } = window;
        const heard = [await reader.lastSpokenPhrase()];
        while (!heard.at(-1)!.startsWith(target as string) && heard.length < (far as number)) {
          await reader.next();
          heard.push(await reader.lastSpokenPhrase());
        }
        if (press) await reader.act();
        return heard;
      },
      [target, FAR, press] as const,
    );
    expect(heard.at(-1), `${where}: reached "${target}"`).toMatch(new RegExp(`^${target}`));
    spoken.push({ where, heard });
    return heard.join("\n");
  };

  const first = await readTo("First screen", `button, ${en.home.start}`);
  for (const id of ["sound", "surprise", "crowd"]) expect(first).toContain(en.dials[id].label);
  for (const [i, id] of STEPS.entries()) {
    await expect(page.getByTestId("drill-step")).toHaveAttribute("data-step", String(i + 1));
    await expect(page.getByTestId("drill-step").getByRole("heading")).toBeFocused();
    const heard = await readTo(`Step ${i + 1}`, `button, ${i === STEPS.length - 1 ? en.drill.finish : en.drill.next}`);
    expect(heard, "the new heading is read first, without searching for it").toMatch(new RegExp(`^heading, ${en.drill.steps[id].title}`));
    expect(heard).toContain(en.drill.steps[id].body);
  }
  await expect(phase(page)).toHaveAttribute("data-phase", "after");
  const after = await readTo("After the drill", `link, ${en.drill.plan}`);
  expect(after).toContain(en.drill.after.title);
  await expect(page).toHaveURL(/\/plan$/);
  await page.evaluate(async () => {
    await window.reader.stop();
    await window.reader.start({ container: document.querySelector("main")! });
  });
  const plan = await readTo("My plan", `button, ${en.plan.print}`, false);
  for (const heading of ["name", "helps", "tell", "walkWith", "meetAt", "before"]) expect(plan).toContain(en.plan.headings[heading]);
  record("READER", { browser: browserName, steps: STEPS.length, phrases: spoken.reduce((n, s) => n + s.heard.length, 0), spoken });
});
