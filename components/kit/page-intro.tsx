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
