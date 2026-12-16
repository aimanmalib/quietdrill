import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { Logo, Mark } from "@/components/kit/logo";

export const metadata: Metadata = { robots: { index: false } };

// Source of the share card and the home-screen icon. `npm run og` screenshots the two boxes into
// public/og.png (1200×630) and app/apple-icon.png (180×180), so both follow the tokens and the copy.
export default async function ShareCardPage() {
  const { t } = await getT();
  return (
    <main className="flex flex-col items-start gap-8 p-8">
      <div data-og="card" className="flex aspect-[1200/630] w-300 flex-col justify-between bg-background">
        <div className="px-16 pt-14">
          <Logo className="text-3xl" />
        </div>
        <p className="px-16 text-7xl font-bold tracking-display text-balance">{t("home.title")}</p>
        <p className="bg-strip px-16 py-7 text-3xl font-semibold text-strip-foreground">{t("home.dialsTitle")}</p>
      </div>
      <div data-og="icon" className="grid size-45 place-items-center bg-primary">
        <Mark className="size-40" />
      </div>
    </main>
  );
}
