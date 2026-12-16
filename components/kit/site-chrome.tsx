import { config } from "@/lib/config";
import { getT } from "@/lib/i18n-server";
import { Logo } from "@/components/kit/logo";
import { LangToggle } from "@/components/kit/lang-toggle";
import { DisplayPanel } from "@/components/site/display-panel";
import { SiteLink } from "@/components/site/site-state";

// prefetch={false} on every <Link> (SiteLink sets it): a prefetch still in flight when the visitor navigates is reported by WebKit as a
// page error ("... due to access control checks"). On a site this small the prefetch buys nothing.
const linkClass = "inline-flex min-h-touch min-w-touch items-center font-semibold underline-offset-4 hover:underline";
const PAGES = ["plan", "teacher", "about"] as const;

/** Always on top of every page: this is practice, and what a fire alarm means at school. */
export async function PracticeStrip() {
  const { t } = await getT();
  return (
    <div className="bg-strip text-strip-foreground">
      <p className="mx-auto max-w-content px-5 py-1 text-xs font-semibold sm:px-8 sm:text-sm" data-testid="practice-strip">
        {t("strip.text")}
      </p>
    </div>
  );
}

/** A circle, half light and half dark. */
function DisplayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
      <circle cx={12} cy={12} r={9} fill="none" stroke="currentColor" strokeWidth={2.4} />
      <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
    </svg>
  );
}

export async function SiteHeader() {
  const { t } = await getT();
  return (
    <header data-chrome className="relative mx-auto flex max-w-content flex-wrap items-center justify-between gap-x-2 px-5 py-1 sm:px-8">
      <SiteLink href="/" aria-label={t("nav.home")} className="inline-flex min-h-touch items-center">
        <Logo className="max-phone:text-lg" />
      </SiteLink>
      <div className="flex flex-wrap items-center gap-x-2 text-sm md:gap-x-6">
        {/* On a phone the same links are in the footer, so the header stays one short row. */}
        <nav aria-label={t("nav.main")} className="flex gap-6 max-md:hidden">
          {PAGES.map((page) => (
            <SiteLink key={page} href={`/${page}`} className={linkClass}>
              {t(`nav.${page}`)}
            </SiteLink>
          ))}
        </nav>
        <LangToggle />
        <DisplayPanel icon={<DisplayIcon />} />
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const { t } = await getT();
  const outside = [
    { href: config.video, label: t("footer.video") },
    { href: config.repo, label: t("footer.source") },
  ].filter((link) => link.href);
  return (
    <footer data-chrome className="mt-section border-t">
      <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 text-sm sm:px-8">
        <p className="text-muted-foreground">{t("footer.built")}</p>
        <nav aria-label={t("nav.footer")} className="flex flex-wrap items-center gap-x-6">
          {PAGES.map((page) => (
            <SiteLink key={page} href={`/${page}`} className={linkClass}>
              {t(`nav.${page}`)}
            </SiteLink>
          ))}
          {outside.map((link) => (
            <a key={link.href} href={link.href} className={linkClass}>
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
