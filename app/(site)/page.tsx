import Link from "next/link";
import dialData from "@/data/dials.json";
import { getT } from "@/lib/i18n-server";
import { StillBuilding } from "@/components/kit/page-intro";
import { Button } from "@/components/ui/button";

// A long translation wraps inside the button instead of pushing the page wider than a small phone.
const cta = "h-auto min-h-13 max-w-full py-2 text-center whitespace-normal max-sm:w-full";

export default async function Home() {
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-content px-5 pt-6 sm:px-8 lg:pt-10">
      <h1 className="text-7xl font-bold tracking-display">{t("home.title")}</h1>
      <p className="mt-4 max-w-prose text-muted-foreground">{t("home.lead")}</p>

      <h2 className="mt-12 text-3xl font-bold tracking-display">{t("home.dialsTitle")}</h2>
      <dl className="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-3">
        {dialData.dials.map(({ id }) => (
          <div key={id} className="border-t-2 border-input pt-4">
            <dt className="text-muted-foreground">{t(`dials.${id}.label`)}</dt>
            <dd className="text-xl font-bold">{t(`dials.${id}.zero`)}</dd>
            <dd className="mt-1">{t(`dials.${id}.effect`)}</dd>
          </div>
        ))}
      </dl>
      <StillBuilding>{t("building.home")}</StillBuilding>

      <p className="mt-section max-w-prose text-lg">{t("home.principle")}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg" className={cta}>
          <Link href="/plan" prefetch={false}>{t("home.planLink")}</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className={cta}>
          <Link href="/teacher" prefetch={false}>{t("home.teacherLink")}</Link>
        </Button>
      </div>
    </div>
  );
}
