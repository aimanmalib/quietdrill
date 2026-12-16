import { getT } from "@/lib/i18n-server";
import { pageMetadata } from "@/lib/page-metadata";
import { PageIntro } from "@/components/kit/page-intro";
import { SetupForm } from "@/components/teacher/setup-form";

export const generateMetadata = () => pageMetadata("/teacher", "teacher");

export default async function TeacherPage() {
  const { t } = await getT();
  return (
    <PageIntro title={t("teacher.title")} lead={t("teacher.lead")}>
      <SetupForm />
    </PageIntro>
  );
}
