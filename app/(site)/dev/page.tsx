import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { Mark } from "@/components/kit/logo";
import { PageIntro } from "@/components/kit/page-intro";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { robots: { index: false } };

const VARIANTS = ["default", "outline", "secondary"] as const;

export default async function DevPage() {
  const { t } = await getT();
  return (
    <PageIntro title={t("dev.title")} lead={t("dev.lead")}>
      <h2 className="mt-10 text-xl font-bold">{t("dev.buttons")}</h2>
      <div className="mt-4 flex flex-wrap gap-3">
        {VARIANTS.flatMap((variant) => [
          <Button key={variant} variant={variant}>{variant}</Button>,
          <Button key={`${variant}-off`} variant={variant} disabled>{`${variant} disabled`}</Button>,
        ])}
      </div>
      <h2 className="mt-10 text-xl font-bold">{t("dev.mark")}</h2>
      <div className="mt-4 flex items-end gap-4">
        <Mark />
        <Mark className="size-32" />
      </div>
    </PageIntro>
  );
}
