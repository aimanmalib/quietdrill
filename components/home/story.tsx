// The story under the product (PRD 5.9): five short sections. Hidden during a drill and on the screens after it.
import type { ReactNode } from "react";
import { getT } from "@/lib/i18n-server";
import { DialPicture } from "@/components/drill/scene";
import { PlanExample } from "@/components/home/plan-example";
import { Cited } from "@/components/site/cited";
import { SiteLink } from "@/components/site/site-state";
import { Button } from "@/components/ui/button";

const DIALS = ["sound", "surprise", "crowd"] as const;
const KNOWN = ["inPerson", "predict"] as const;
const UNKNOWN = ["carry", "tested"] as const;
const MEASURES = ["stress", "steps", "plan"] as const;
const QUESTIONS = ["therapy", "flash", "store", "silent"] as const;
const column = "mx-auto max-w-content px-5 sm:px-8";
const link = "inline-flex min-h-touch items-center font-semibold underline underline-offset-4 hover:decoration-2";

const Title = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="text-3xl font-bold tracking-display">{children}</h2>
);

export async function Story() {
  const { t } = await getT();
  return (
    <div data-chrome data-start-only data-testid="story">
      <section aria-labelledby="story-why" className={`${column} pt-section`}>
        <Title id="story-why">{t("story.why.title")}</Title>
        <div className="mt-6">
          {DIALS.map((id) => (
            <div key={id} className="grid grid-cols-1 gap-x-10 gap-y-3 border-t-2 border-input py-6 sm:grid-cols-[calc(var(--container-form)/2)_minmax(0,1fr)] wide:grid-cols-[calc(var(--container-form)/2)_minmax(0,1fr)_minmax(0,1fr)]">
              <div className="max-sm:max-w-form sm:row-span-2 wide:row-span-1">
                <DialPicture dial={id} />
              </div>
              <div>
                <h3 className="text-xl font-bold">{t(`dials.${id}.label`)}</h3>
                <p className="mt-2 max-w-line text-lg font-semibold">{t(`story.why.${id}.does`)}</p>
              </div>
              <p className="max-w-line text-muted-foreground">
                <Cited text={t(`story.why.${id}.says`)} />
              </p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-x-16 gap-y-8 border-t-2 border-input pt-8 wide:grid-cols-2">
          <p className="max-w-line text-xl font-semibold leading-snug text-primary" data-testid="principle">{t("home.principle")}</p>
          <div>
            <h3 className="text-xl font-bold">{t("story.different.title")}</h3>
            <p className="mt-2 max-w-line"><Cited text={t("story.different.text")} /></p>
          </div>
        </div>
      </section>

      <section aria-labelledby="story-plan" className="mt-section bg-floor">
        <div className={`${column} grid items-center gap-10 py-section wide:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] wide:gap-16`}>
          <div>
            <Title id="story-plan">{t("story.plan.title")}</Title>
            <p className="mt-4 max-w-line text-lg">{t("story.plan.text")}</p>
            <Button asChild size="lg" className="mt-6 h-auto! min-h-start max-w-full py-2 text-lg whitespace-normal">
              <SiteLink href="/plan">{t("home.planLink")}</SiteLink>
            </Button>
          </div>
          <PlanExample />
        </div>
      </section>

      <section aria-labelledby="story-teachers" className={`${column} grid grid-cols-1 gap-x-16 gap-y-3 pt-section wide:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]`}>
        <Title id="story-teachers">{t("story.teachers.title")}</Title>
        <div>
          <p className="max-w-line text-lg">{t("story.teachers.text")}</p>
          <SiteLink href="/teacher" className={`mt-2 ${link}`}>{t("home.teacherLink")}</SiteLink>
        </div>
      </section>

      <section aria-labelledby="story-know" className={`${column} pt-section`}>
        <Title id="story-know">{t("story.know.title")}</Title>
        <div className="mt-6 grid grid-cols-1 gap-x-16 gap-y-8 wrap-break-word wide:grid-cols-2">
          <div>
            <h3 className="text-xl font-bold">{t("story.know.yes.title")}</h3>
            <ul className="mt-3 max-w-line list-disc space-y-3 pl-6">
              {KNOWN.map((id) => <li key={id}><Cited text={t(`story.know.yes.${id}`)} /></li>)}
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-bold">{t("story.know.no.title")}</h3>
            <ul className="mt-3 max-w-line list-disc space-y-3 pl-6">
              {UNKNOWN.map((id) => <li key={id}>{t(`story.know.no.${id}`)}</li>)}
            </ul>
            <p className="mt-6 font-bold">{t("story.know.measure.title")}</p>
            <ul className="mt-2 max-w-line list-disc space-y-1 pl-6">
              {MEASURES.map((id) => <li key={id}>{t(`story.know.measure.${id}`)}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="story-questions" className={`${column} grid grid-cols-1 gap-x-16 gap-y-4 pt-section wide:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]`}>
        <Title id="story-questions">{t("story.questions.title")}</Title>
        <div className="border-b-2 border-input">
          {QUESTIONS.map((id) => (
            <details key={id} className="group border-t-2 border-input">
              <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {t(`story.questions.${id}.q`)}
                <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
                  <path d="M5 12h14" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
                  <path d="M12 5v14" stroke="currentColor" strokeWidth={3} strokeLinecap="round" className="group-open:hidden" />
                </svg>
              </summary>
              <p className="max-w-line pb-5">{t(`story.questions.${id}.a`)}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
