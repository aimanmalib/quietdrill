"use client";

// The second printed page (PRD 5.8, J12): the eight drill steps as pictures, for a student who reads pictures more
// easily than words. Each frame is the drill's own scene at the camera zone of that step, with the class wording of
// the step title (the paper is for school). Off until the student ticks it; then it prints on a page of its own.
import drillData from "@/data/drill.json";
import planData from "@/data/plan.json";
import { useT } from "@/components/kit/providers";
import { StepPicture } from "@/components/drill/scene";

type Zone = keyof typeof drillData.camera.zones;
type Sound = keyof typeof planData.pictures.rings;
const { rows, rings } = planData.pictures;

export function StepSheet() {
  const { t } = useT();
  return (
    <article className="qd-sheet qd-steps" data-testid="step-sheet">
      <header className="qd-sheet-head">
        <p className="qd-sheet-title">{t("plan.pictures.title")}</p>
      </header>
      <ol className="qd-steps-grid">
        {drillData.steps.map((step, i) => (
          <li key={step.id} data-step={step.id}>
            <div className="qd-steps-frame">
              <StepPicture
                zone={drillData.camera.zones[step.scene as Zone] as [number, number]}
                rows={rows as [number, number]}
                you={step.you}
                teacher={step.teacher}
                rings={rings[((step as { sound?: string }).sound ?? "on") as Sound]}
                youLabel={t("home.you")}
              />
            </div>
            <p>
              <span className="qd-steps-n">{i + 1}</span>
              <span>{t(`drill.steps.${step.id}.title`)}</span>
            </p>
          </li>
        ))}
      </ol>
      <p className="qd-sheet-foot">{t("plan.footer")}</p>
    </article>
  );
}
