"use client";

// My plan (PRD 5.8): every field optional, nothing saved. The form has no key tied to the language, so switching
// language keeps what was typed. The dials of the last drill come from page memory and only if the student asks.
import { useEffect, useState, type ReactNode } from "react";
import planData from "@/data/plan.json";
import { useT } from "@/components/kit/providers";
import { useSetup, useSiteState } from "@/components/site/site-state";
import { Button } from "@/components/ui/button";
import { wrap } from "@/components/drill/steps";
import { planLabel } from "@/components/plan/plan-label";
import { PlanSheet, PrintCopy } from "@/components/plan/plan-sheet";
import { StepSheet } from "@/components/plan/step-sheet";
import { emptyPlan, planSections, planText, type Plan } from "@/lib/drill/plan.ts";

const rules = planData.plan;
export const field = "min-h-touch w-full min-w-0 rounded-lg border-2 border-input bg-surface px-3 py-2 text-foreground";
const choice = "flex min-h-touch items-center gap-3 py-1";
const box = "size-5 shrink-0 accent-primary";

function Group({ legend, children, note }: { legend: string; children: ReactNode; note?: string }) {
  return (
    <fieldset className="mt-7 first:mt-0">
      <legend className="text-lg font-bold">{legend}</legend>
      {note ? <p className="mt-1 text-sm text-muted-foreground">{note}</p> : null}
      <div className="mt-2">{children}</div>
    </fieldset>
  );
}

function Text({ label, value, max, onChange, testId }: { label: string; value: string; max: number; onChange: (v: string) => void; testId: string }) {
  const { t } = useT();
  return (
    <label className="mt-2 block">
      <span className="block font-semibold">{label}</span>
      <span className="block text-sm text-muted-foreground">{t("plan.chars", { n: max })}</span>
      <input type="text" value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} className={`${field} mt-1`} data-testid={testId} />
    </label>
  );
}

export function PlanForm() {
  const { t } = useT();
  const setup = useSetup();
  const { lastRun } = useSiteState();
  const [plan, setPlan] = useState<Plan>(() => emptyPlan());
  const [status, setStatus] = useState("");
  const set = <K extends keyof Plan>(key: K, value: Plan[K]) => {
    setPlan((p) => ({ ...p, [key]: value }));
    setStatus("");
  };
  const toggle = (key: "helps" | "signals", id: string) =>
    set(key, plan[key].includes(id) ? plan[key].filter((x) => x !== id) : [...plan[key], id]);

  // The meeting place from a teacher's link fills the field once, if it is still empty.
  useEffect(() => {
    if (setup.meetAt) setPlan((p) => (p.meetAt ? p : { ...p, meetAt: setup.meetAt! }));
  }, [setup.meetAt]);

  const sections = planSections(plan, rules, lastRun, planLabel(t));

  const copy = async () => {
    const text = planText(sections, t("plan.title"), t("plan.footer"), (id) => t(`plan.headings.${id}`));
    try {
      await navigator.clipboard.writeText(text);
      setStatus(t("plan.copied"));
    } catch {
      setStatus(t("plan.copyFailed"));
    }
  };
  const clear = () => {
    setPlan(emptyPlan(setup));
    setStatus(t("plan.cleared"));
  };

  return (
    <div className="mt-8 wide:grid wide:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] wide:items-start wide:gap-12">
      <form aria-label={t("plan.formLabel")} onSubmit={(e) => e.preventDefault()} className="max-w-line" data-testid="plan-form">
        <Text label={t("plan.headings.name")} value={plan.name} max={rules.nameMax} onChange={(v) => set("name", v)} testId="plan-name" />

        <Group legend={t("plan.headings.helps")}>
          {rules.helps.map((id) => (
            <label key={id} className={choice}>
              <input type="checkbox" className={box} checked={plan.helps.includes(id)} onChange={() => toggle("helps", id)} />
              <span>{t(`plan.helps.${id}`)}</span>
            </label>
          ))}
          <Text label={t("plan.other.helps")} value={plan.helpsOther} max={rules.helpsOtherMax} onChange={(v) => set("helpsOther", v)} testId="plan-helps-other" />
        </Group>

        <Group legend={t("plan.headings.tell")}>
          {[null, ...rules.tell].map((id) => (
            <label key={id ?? "none"} className={choice}>
              <input type="radio" name="tell" className={box} checked={plan.tell === id} onChange={() => set("tell", id)} />
              <span>{id ? t(`plan.tell.${id}`) : t("plan.tellNone")}</span>
            </label>
          ))}
        </Group>

        <div className="mt-7">
          <Text label={t("plan.headings.walkWith")} value={plan.walkWith} max={rules.walkWithMax} onChange={(v) => set("walkWith", v)} testId="plan-walk-with" />
          <Text label={t("plan.headings.meetAt")} value={plan.meetAt} max={rules.meetAtMax} onChange={(v) => set("meetAt", v)} testId="plan-meet-at" />
        </div>

        <Group legend={t("plan.headings.signals")}>
          {rules.signals.map((id) => (
            <label key={id} className={choice}>
              <input type="checkbox" className={box} checked={plan.signals.includes(id)} onChange={() => toggle("signals", id)} />
              <span>{t(`plan.signals.${id}`)}</span>
            </label>
          ))}
          <Text label={t("plan.other.signals")} value={plan.signalOther} max={rules.signalOtherMax} onChange={(v) => set("signalOther", v)} testId="plan-signal-other" />
        </Group>

        <Group legend={t("plan.headings.before")} note={t("plan.beforeNote")}>
          <ul className="list-disc space-y-1 pl-6">
            {rules.before.map((id) => (
              <li key={id}>{t(`plan.before.${id}`)}</li>
            ))}
          </ul>
        </Group>

        {lastRun ? (
          <Group legend={t("plan.headings.practiced")} note={t("plan.practicedNote")}>
            <label className={choice}>
              <input type="checkbox" className={box} checked={plan.practiced} onChange={(e) => set("practiced", e.target.checked)} data-testid="plan-practiced" />
              <span>{t("plan.practicedAdd")}</span>
            </label>
          </Group>
        ) : null}

        <Group legend={t("plan.pictures.title")} note={t("plan.pictures.note")}>
          <label className={choice}>
            <input type="checkbox" className={box} checked={plan.pictures} onChange={(e) => set("pictures", e.target.checked)} data-testid="plan-pictures" />
            <span>{t("plan.pictures.add")}</span>
          </label>
        </Group>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button type="button" size="lg" className={`${wrap} min-h-touch text-lg`} onClick={() => window.print()}>{t("plan.print")}</Button>
          <Button type="button" variant="outline" size="lg" className={`${wrap} min-h-touch text-lg`} onClick={copy}>{t("plan.copy")}</Button>
          <Button type="button" variant="outline" size="lg" className={`${wrap} min-h-touch text-lg`} onClick={clear}>{t("plan.clear")}</Button>
        </div>
        <p role="status" className="mt-3 min-h-touch font-semibold" data-testid="plan-status">{status}</p>
      </form>

      <div className="mt-10 wide:sticky wide:top-4 wide:mt-0">
        <h2 className="mb-3 font-semibold text-muted-foreground">{t("plan.preview")}</h2>
        <PlanSheet sections={sections} />
        {plan.pictures ? <div className="mt-6"><StepSheet /></div> : null}
      </div>
      <PrintCopy sections={sections} pictures={plan.pictures} />
    </div>
  );
}
