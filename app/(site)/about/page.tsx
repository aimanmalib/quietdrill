import type { ReactNode } from "react";
import cogaData from "@/data/coga.json";
import sourceData from "@/data/sources.json";
import { getT } from "@/lib/i18n-server";
import { pageMetadata } from "@/lib/page-metadata";
import { FactTable } from "@/components/about/fact-table";
import { PageIntro } from "@/components/kit/page-intro";
import { Cited, textLink } from "@/components/site/cited";

export const generateMetadata = () => pageMetadata("/about", "about");

const CHECKS = ["keyboard", "silent", "contrast", "touch", "narrow", "axe", "reader"] as const;
const LIMITS = ["people", "browsers", "loudness"] as const;

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`about-${id}`} className="mt-12 grid grid-cols-1 gap-x-16 gap-y-3 wide:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <h2 id={`about-${id}`} className="text-3xl font-bold tracking-display">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default async function AboutPage() {
  const { locale, t } = await getT();
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  const readOn = (date: string) => t("about.sources.read", { date: day.format(new Date(date)) });
  return (
    <PageIntro title={t("about.title")} lead={t("about.lead")}>
      <Part id="privacy" title={t("about.privacyTitle")}>
        <p className="max-w-line">{t("about.privacy")}</p>
        <p className="mt-4 max-w-line">{t("about.host")}</p>
      </Part>

      <Part id="alerts" title={t("about.alertsTitle")}>
        <p className="max-w-line">{t("about.alerts")}</p>
      </Part>

      <Part id="access" title={t("about.access.title")}>
        <p className="max-w-line">{t("about.access.target")}</p>
        <ul className="mt-3 max-w-line list-disc space-y-2 pl-6">
          {CHECKS.map((id) => <li key={id}>{t(`about.access.checks.${id}`)}</li>)}
        </ul>
        <h3 className="mt-6 text-xl font-bold">{t("about.access.limitsTitle")}</h3>
        <ul className="mt-3 max-w-line list-disc space-y-2 pl-6">
          {LIMITS.map((id) => <li key={id}>{t(`about.access.limits.${id}`)}</li>)}
        </ul>
      </Part>

      <Part id="coga" title={t("about.coga.title")}>
        <p className="max-w-line"><Cited text={t("about.coga.lead")} links={{ w3c: cogaData }} /></p>
        <FactTable
          testId="coga"
          label={t("about.coga.title")}
          head={[t("about.coga.objective"), t("about.coga.what")]}
          rows={cogaData.objectives.map(({ id, name, gap }) => ({
            id,
            title: name[locale],
            body: (
              <>
                <p className="max-w-line">{t(`about.coga.rows.${id}.does`)}</p>
                {gap ? <p className="mt-2 max-w-line text-muted-foreground">{t("about.coga.notYet", { gap: t(`about.coga.rows.${id}.gap`) })}</p> : null}
              </>
            ),
          }))}
        />
      </Part>

      <Part id="sources" title={t("about.sources.title")}>
        <p className="max-w-line">{t("about.sources.lead")}</p>
        <FactTable
          testId="sources"
          label={t("about.sources.title")}
          head={[t("about.sources.source"), t("about.sources.supports")]}
          rows={sourceData.sources.map((s) => ({
            id: s.id,
            title: <a href={s.url} className={`-my-2.5 inline-block min-w-touch py-2.5 ${textLink}`}>{s.name}</a>,
            body: (
              <>
                <p className="max-w-line">{s.supports[locale]}</p>
                <p className="mt-1 text-sm text-muted-foreground">{readOn(s.read)}</p>
              </>
            ),
          }))}
        />
      </Part>
    </PageIntro>
  );
}
