import { getT } from "@/lib/i18n-server";
import { pageMetadata } from "@/lib/page-metadata";
import { PageIntro, StillBuilding } from "@/components/kit/page-intro";

export const generateMetadata = () => pageMetadata("/teacher", "teacher");

export default async function TeacherPage() {
  const { t } = await getT();
  return (
    <PageIntro title={t("teacher.title")} lead={t("teacher.lead")}>
      <p className="mt-4 max-w-prose">{t("teacher.warning")}</p>
      <StillBuilding>{t("building.page")}</StillBuilding>
    </PageIntro>
  );
}
