"use client";

// The small block on the start screen when the page was opened with a teacher's link (PRD 5.2), and the extra lines that
// link adds to steps 4, 6 and 7 (PRD 5.6). Everything is shown as plain text. The page cannot know who made the link.
import { useT } from "@/components/kit/providers";
import { useSiteState } from "@/components/site/site-state";
import type { Setup } from "@/lib/drill/link.ts";
import type { T } from "@/lib/i18n";

/** "Thursday, December 17, in the morning", in the page language. */
export function drillDay(t: T, locale: string, setup: Setup) {
  if (!setup.date) return "";
  const [y, m, d] = setup.date.split("-").map(Number);
  const day = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric" }).format(new Date(y, m - 1, d));
  return setup.time ? t(`link.when.${setup.time}`, { day }) : day;
}

export function LinkNote() {
  const { t, locale } = useT();
  const { link } = useSiteState();
  if (link.status === "none") return null;
  if (link.status === "broken") {
    return <p role="status" className="mt-3 font-semibold wide:col-span-2" data-testid="link-broken">{t("link.broken")}</p>;
  }
  const { setup } = link;
  const when = drillDay(t, locale, setup);
  return (
    <div className="mt-3 max-w-line rounded-lg border-2 border-input bg-surface px-4 py-3 wide:col-span-2" data-testid="link-note">
      <p className="font-semibold">{t("link.came")}</p>
      {when ? <p>{t("link.next", { when })}</p> : null}
      {setup.note ? <p className="[overflow-wrap:anywhere]">{t("link.note", { note: setup.note })}</p> : null}
    </div>
  );
}

/** The line a teacher's link adds to a step, or "". */
export function stepExtra(t: T, step: string, setup: Setup) {
  if (step === "line-up" && setup.leader) return t("link.leader", { leader: setup.leader });
  if (step === "meeting-place" && setup.meetAt) return t("link.place", { place: setup.meetAt });
  if (step === "names" && setup.minutes) return t("link.minutes", { n: setup.minutes });
  return "";
}
