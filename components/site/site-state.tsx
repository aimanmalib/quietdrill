"use client";

// What the site remembers while it is open, and nowhere else: a teacher's setup from the link (#s=…) and the dials of the
// last drill. Both live in page memory. Closing or reloading the tab forgets the dials; the setup is in the address itself.
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import planData from "@/data/plan.json";
import { decodeSetup, type Decoded, type Setup } from "@/lib/drill/link.ts";
import type { Dials } from "@/lib/drill/types.ts";
import { alarmChoices } from "@/lib/drill-data";

type SiteState = {
  /** "none" until a link with #s= is opened. */
  link: Decoded;
  /** The fragment to carry on every internal link, with "#", or "" without a setup. */
  fragment: string;
  lastRun: Dials | null;
  setLastRun: (dials: Dials | null) => void;
};

const Ctx = createContext<SiteState | null>(null);
const NONE: Decoded = { status: "none" };

/** Today as YYYY-MM-DD in the reader's own time zone. */
export function localToday(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function SiteStateProvider({ children }: { children: ReactNode }) {
  const [link, setLink] = useState<Decoded>(NONE);
  const [fragment, setFragment] = useState("");
  const [lastRun, setLastRun] = useState<Dials | null>(null);

  useEffect(() => {
    const read = () => {
      const hash = window.location.hash;
      const decoded = decodeSetup(hash, planData.setup, alarmChoices, localToday());
      // A hash without s= (for example a heading anchor) leaves the setup already in memory alone.
      if (decoded.status === "none") return;
      setLink(decoded);
      setFragment(decoded.status === "ok" ? hash : "");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const value = useMemo(() => ({ link, fragment, lastRun, setLastRun }), [link, fragment, lastRun]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSiteState() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useSiteState must be used inside <SiteStateProvider>");
  return value;
}

/** The teacher's setup, or an empty one. */
export function useSetup(): Setup {
  const { link } = useSiteState();
  return link.status === "ok" ? link.setup : {};
}

/** An internal link that keeps the teacher's setup in the address, so a reload or a shared link still has it. */
export function SiteLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & { href: string }) {
  const { fragment } = useSiteState();
  return <Link href={href + fragment} prefetch={false} {...rest} />;
}

/** Skip to content without "#main" in the address, which would push the teacher's setup out of it. */
export function SkipLink({ children, className }: { children: ReactNode; className: string }) {
  const onClick = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
    const main = document.getElementById("main");
    if (!main) return;
    e.preventDefault();
    main.focus();
    main.scrollIntoView();
  }, []);
  return (
    <a href="#main" className={className} onClick={onClick}>
      {children}
    </a>
  );
}
