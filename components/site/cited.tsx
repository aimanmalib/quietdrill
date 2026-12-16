import type { ReactNode } from "react";
import sourceData from "@/data/sources.json";

type Link = { name: string; url: string };
const SOURCES: Record<string, Link> = Object.fromEntries(sourceData.sources.map((s) => [s.id, s]));
export const textLink = "underline underline-offset-4 hover:decoration-2";

export const sourceIds = (text: string) => [...text.matchAll(/\{([\w-]+)\}/g)].map((m) => m[1]);

/** A sentence from messages/*.json in which `{source-id}` becomes a link to that entry of data/sources.json. */
export function Cited({ text, links = SOURCES }: { text: string; links?: Record<string, Link> }): ReactNode {
  return text.split(/(\{[\w-]+\})/).map((part, i) => {
    const link = i % 2 ? links[part.slice(1, -1)] : undefined;
    if (!link) return part;
    return <a key={i} href={link.url} className={textLink}>{link.name}</a>;
  });
}
