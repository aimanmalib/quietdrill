// My plan: what the student filled in, turned into the sections of the printed page and the copied text.
// Nothing here stores anything.
import { cleanText, type Setup } from "./link.ts";
import type { DialId, Dials } from "./types.ts";

export type PlanRules = {
  nameMax: number;
  helps: string[];
  helpsOtherMax: number;
  tell: string[];
  walkWithMax: number;
  meetAtMax: number;
  signals: string[];
  signalOtherMax: number;
  before: string[];
};

export type Plan = {
  name: string;
  helps: string[];
  helpsOther: string;
  tell: string | null;
  walkWith: string;
  meetAt: string;
  signals: string[];
  signalOther: string;
  /** Add the dials of the last drill. Off until the student turns it on. */
  practiced: boolean;
  /** Print the eight steps as pictures on a second page. Off until the student turns it on. */
  pictures: boolean;
};

export type PlanSection = { id: "name" | "helps" | "tell" | "walkWith" | "meetAt" | "signals" | "before" | "practiced"; items: string[] };

/** Looks up a label, for example label("helps", "hold") or label("sound", "2"). */
export type Label = (group: string, id: string) => string;

export const emptyPlan = (setup: Setup = {}): Plan => ({
  name: "",
  helps: [],
  helpsOther: "",
  tell: null,
  walkWith: "",
  meetAt: setup.meetAt ?? "",
  signals: [],
  signalOther: "",
  practiced: false,
  pictures: false,
});

const DIALS: DialId[] = ["sound", "surprise", "crowd"];

/** The sections to show, in page order. Empty ones are left out; "before" is always there, as boxes to tick with a pen. */
export function planSections(plan: Plan, rules: PlanRules, lastRun: Dials | null, label: Label): PlanSection[] {
  const text = (value: string, max: number) => [cleanText(value, max)].filter(Boolean);
  // Keep the order of the data file, whatever order the boxes were ticked in.
  const picked = (group: string, ids: string[], chosen: string[]) => ids.filter((id) => chosen.includes(id)).map((id) => label(group, id));
  const sections: PlanSection[] = [
    { id: "name", items: text(plan.name, rules.nameMax) },
    { id: "helps", items: [...picked("helps", rules.helps, plan.helps), ...text(plan.helpsOther, rules.helpsOtherMax)] },
    { id: "tell", items: picked("tell", rules.tell, plan.tell ? [plan.tell] : []) },
    { id: "walkWith", items: text(plan.walkWith, rules.walkWithMax) },
    { id: "meetAt", items: text(plan.meetAt, rules.meetAtMax) },
    { id: "signals", items: [...picked("signals", rules.signals, plan.signals), ...text(plan.signalOther, rules.signalOtherMax)] },
    { id: "before", items: rules.before.map((id) => label("before", id)) },
    { id: "practiced", items: plan.practiced && lastRun ? DIALS.map((dial) => label(dial, String(lastRun[dial]))) : [] },
  ];
  return sections.filter((s) => s.items.length > 0);
}

/** The same page as plain text, for Copy as text. */
export function planText(sections: PlanSection[], title: string, footer: string, heading: (id: PlanSection["id"]) => string): string {
  const blocks = sections.map(({ id, items }) => {
    const mark = id === "before" ? "[ ] " : items.length > 1 ? "- " : "";
    return [heading(id), ...items.map((item) => mark + item)].join("\n");
  });
  return [title, ...blocks, footer].join("\n\n") + "\n";
}
