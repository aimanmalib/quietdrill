import type { ReactNode } from "react";
import { getT } from "@/lib/i18n-server";
import { PracticeStrip, SiteFooter, SiteHeader } from "@/components/kit/site-chrome";
import { SiteStateProvider, SkipLink } from "@/components/site/site-state";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const { t } = await getT();
  return (
    <SiteStateProvider>
      <SkipLink className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-background focus:px-4 focus:py-3 focus:font-semibold">
        {t("nav.skip")}
      </SkipLink>
      <PracticeStrip />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <SiteFooter />
    </SiteStateProvider>
  );
}
