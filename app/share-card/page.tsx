import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { Logo, Mark } from "@/components/kit/logo";
import { Scene } from "@/components/drill/scene";

export const metadata: Metadata = { robots: { index: false } };

const ZERO = { sound: 0, surprise: 0, crowd: 0 } as const;

/** One share card: the name, the line from the first screen, the real scene with every dial at zero, and the strip. */
async function Card({ og, size }: { og: string; size: string }) {
  const { t } = await getT();
  const chips = [t("share.dials"), t("share.zero"), t("share.flash")];
  return (
    <div data-og={og} className={`flex flex-col bg-background ${size}`}>
      <div className="flex flex-1 flex-col justify-center gap-5 px-16">
        <Logo className="text-3xl" />
        <p className="text-7xl font-bold tracking-display text-balance">{t("home.title")}</p>
      </div>
      <div aria-hidden="true">
        <Scene dials={ZERO} label={t("home.scene")} you={t("home.you")} />
      </div>
      <div className="flex items-center justify-between gap-6 bg-strip px-16 py-6 text-strip-foreground">
        <ul className="flex gap-3">
          {chips.map((chip) => (
            <li key={chip} className="rounded-full border-2 border-current px-4 py-1 text-xl font-semibold">{chip}</li>
          ))}
        </ul>
        <p className="text-xl font-semibold">{t("share.event")}</p>
      </div>
    </div>
  );
}

// Source of the share card, the repository card and the home-screen icon. `npm run og` screenshots the boxes into
// public/og.png (1200×630), brand/social-preview.png (1280×640) and app/apple-icon.png (180×180), so all follow the
// tokens and the copy.
export default async function ShareCardPage() {
  return (
    <main className="flex flex-col items-start gap-8 p-8">
      <Card og="card" size="aspect-[1200/630] w-300" />
      <Card og="social" size="aspect-[2/1] w-320" />
      <div data-og="icon" className="grid size-45 place-items-center bg-primary">
        <Mark className="size-40" />
      </div>
    </main>
  );
}
