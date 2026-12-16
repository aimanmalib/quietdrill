import { getT } from "@/lib/i18n-server";
import { pageMetadata } from "@/lib/page-metadata";
import { PageIntro } from "@/components/kit/page-intro";
import { PlanForm } from "@/components/plan/plan-form";

export const generateMetadata = () => pageMetadata("/plan", "plan");

export default async function PlanPage() {
  const { t } = await getT();
  return (
    <PageIntro title={t("plan.title")} lead={t("plan.lead")}>
      <PlanForm />
    </PageIntro>
  );
}
