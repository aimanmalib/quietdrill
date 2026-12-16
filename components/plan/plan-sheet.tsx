"use client";

// The printed plan (PRD 5.8), drawn like the evacuation plan on a classroom wall: thick frame, the school strip on top,
// two columns, a footer line. It reads in black and white. Sizes are in em here; app/globals.css sets the base in pt for
// paper, so a larger text setting on screen never pushes it onto a second page.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/components/kit/providers";
import { PlanStrip } from "@/components/drill/scene";
import { StepSheet } from "@/components/plan/step-sheet";
import type { PlanSection } from "@/lib/drill/plan.ts";

export function PlanSheet({ sections }: { sections: PlanSection[] }) {
  const { t } = useT();
  const name = sections.find((s) => s.id === "name")?.items[0];
  const rest = sections.filter((s) => s.id !== "name");
  return (
    <article className="qd-sheet" data-testid="plan-sheet">
      <div className="qd-sheet-strip">
        <PlanStrip you={t("home.you")} />
      </div>
      <header className="qd-sheet-head">
        <p className="qd-sheet-title">{t("plan.title")}</p>
        {name ? <p data-testid="sheet-name">{name}</p> : null}
      </header>
      <div className="qd-sheet-cols">
        {rest.map(({ id, items }) => (
          <section key={id} data-section={id}>
            <h3>{t(`plan.headings.${id}`)}</h3>
            <ul className={id === "before" ? "qd-boxes" : undefined}>
              {items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="qd-sheet-foot">{t("plan.footer")}</p>
    </article>
  );
}

/** A second copy straight under <body>, the only thing on paper. Hidden on screen, so it is never read twice.
 * With `pictures`, the eight steps follow on a page of their own. */
export function PrintCopy({ sections, pictures }: { sections: PlanSection[]; pictures: boolean }) {
  const [body, setBody] = useState<HTMLElement | null>(null);
  useEffect(() => setBody(document.body), []);
  if (!body) return null;
  return createPortal(
    <div className="qd-print" data-testid="print-copy">
      <PlanSheet sections={sections} />
      {pictures ? <StepSheet /> : null}
    </div>,
    body,
  );
}
