import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { config } from "@/lib/config";

/** Title, description, canonical address and share card for one public page. `section` is its key in messages/*.json. */
export async function pageMetadata(path: string, section?: "plan" | "teacher" | "about"): Promise<Metadata> {
  const { t } = await getT();
  const title = section ? `${t(`${section}.title`)} | ${config.name}` : t("meta.title");
  const description = section ? t(`${section}.lead`) : t("meta.description");
  const card = { url: "/og.png", width: 1200, height: 630, alt: t("home.title") };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: config.name, title, description, url: path, images: [card] },
    twitter: { card: "summary_large_image", title, description, images: [card.url] },
  };
}
