import { getT } from "@/lib/i18n-server";
import { pageMetadata } from "@/lib/page-metadata";
import { PageIntro, StillBuilding } from "@/components/kit/page-intro";

export const generateMetadata = () => pageMetadata("/about", "about");

export default async function AboutPage() {
  const { t } = await getT();
  return (
    <PageIntro title={t("about.title")} lead={t("about.lead")}>
      {(["privacy", "alerts"] as const).map((id) => (
        <section key={id} className="mt-10 max-w-prose">
          <h2 className="text-xl font-bold">{t(`about.${id}Title`)}</h2>
          <p className="mt-2">{t(`about.${id}`)}</p>
        </section>
      ))}
      <StillBuilding>{t("building.page")}</StillBuilding>
    </PageIntro>
  );
}
