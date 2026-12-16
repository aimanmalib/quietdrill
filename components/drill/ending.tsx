"use client";

// How a drill ends (PRD 5.7): Stopped, or the whole drill with one optional question. No points, no badges,
// and never a suggestion to turn a dial up.
import { useT } from "@/components/kit/providers";
import { SiteLink } from "@/components/site/site-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, useFocusOnChange, wrap } from "@/components/drill/steps";
import type { DialId, Feel, Level, State } from "@/lib/drill/types.ts";

const DIALS: DialId[] = ["sound", "surprise", "crowd"];
const FEELS: Feel[] = ["okay", "bit", "much"];

export function Ending({ state, onFeel, onDown, onHome }: {
  state: State;
  onFeel: (feel: Feel) => void;
  onDown: (dial: DialId, level: Level) => void;
  onHome: () => void;
}) {
  const { t } = useT();
  const done = state.phase === "after";
  const heading = useFocusOnChange(state.phase);
  const raised = DIALS.filter((d) => state.dials[d] > 0);
  const reply = state.feel === "bit" && raised.length === 0 ? "bitZero" : state.feel;
  return (
    <Card testId={done ? "drill-after" : "drill-stopped"}>
      <h2 ref={heading} tabIndex={-1} className="text-step font-bold tracking-display outline-none">
        {t(done ? "drill.after.title" : "drill.stopped.title")}
      </h2>
      {done ? null : <p className="mt-3 text-lg">{t("drill.stopped.body")}</p>}
      {state.lastRun && state.lastRun.sound > 0 ? (
        <p className="mt-3 font-semibold" data-testid="volume-up">{t("drill.volumeUp")}</p>
      ) : null}
      {done ? (
        <div className="mt-5 border-t-2 border-border pt-5">
          <p className="text-lg" id="feel-question">{t("drill.after.ask")}</p>
          <div role="group" aria-labelledby="feel-question" className="mt-3 flex flex-wrap gap-3">
            {FEELS.map((feel) => (
              <Button key={feel} type="button" variant="outline" className={`${wrap} min-h-touch aria-pressed:border-primary aria-pressed:bg-secondary`} aria-pressed={state.feel === feel} onClick={() => onFeel(feel)}>
                {t(`drill.after.feel.${feel}`)}
              </Button>
            ))}
          </div>
          {reply ? <p role="status" className="mt-4" data-testid="feel-reply">{t(`drill.after.reply.${reply}`)}</p> : null}
          {state.feel === "bit" && raised.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-3">
              {raised.map((dial) => (
                <Button key={dial} type="button" variant="outline" className={`${wrap} min-h-touch`} onClick={() => onDown(dial, (state.dials[dial] - 1) as Level)}>
                  {t("dials.down", { dial: t(`dials.${dial}.label`) })}
                </Button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <SiteLink href="/plan" className={buttonVariants({ size: "lg", className: `${wrap} min-h-touch text-lg` })}>{t("drill.plan")}</SiteLink>
        <Button type="button" variant="outline" size="lg" className={`${wrap} min-h-touch text-lg`} onClick={onHome}>{t("check.back")}</Button>
      </div>
    </Card>
  );
}
