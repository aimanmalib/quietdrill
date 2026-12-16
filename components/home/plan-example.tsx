"use client";

// The real plan sheet with an example student in it, so this picture can never differ from what prints.
import planData from "@/data/plan.json";
import { useT } from "@/components/kit/providers";
import { PlanSheet } from "@/components/plan/plan-sheet";
import { planLabel } from "@/components/plan/plan-label";
import { emptyPlan, planSections } from "@/lib/drill/plan.ts";

export function PlanExample() {
  const { t } = useT();
  const student = t("story.plan.example.name");
  const plan = {
    ...emptyPlan(),
    ...planData.example,
    name: student,
    helpsOther: t("story.plan.example.helpsOther"),
    walkWith: t("story.plan.example.walkWith"),
    meetAt: t("story.plan.example.meetAt"),
  };
  return (
    <div role="img" aria-label={t("story.plan.picture", { student })} className="qd-paper" data-testid="plan-example">
      <div aria-hidden="true">
        <PlanSheet sections={planSections(plan, planData.plan, null, planLabel(t))} />
      </div>
    </div>
  );
}
