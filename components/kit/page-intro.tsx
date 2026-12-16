import type { ReactNode } from "react";

/** The one page column: title, one lead sentence, then the page. */
export function PageIntro({ title, lead, children }: { title: string; lead: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-content px-5 pt-8 sm:px-8 lg:pt-12">
      <h1 className="max-w-prose text-3xl font-bold tracking-display">{title}</h1>
      <p className="mt-4 max-w-prose text-lg text-muted-foreground">{lead}</p>
      {children}
    </div>
  );
}

/** Says plainly that a part of the page is not there yet. */
export function StillBuilding({ children }: { children: ReactNode }) {
  return (
    <p data-testid="building" className="mt-8 max-w-prose rounded-lg border border-input px-5 py-4">
      {children}
    </p>
  );
}
