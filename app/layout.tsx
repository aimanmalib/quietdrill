import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { config, siteUrl } from "@/lib/config";
import { displayBoot } from "@/lib/display";
import { getT } from "@/lib/i18n-server";
import { pageMetadata } from "@/lib/page-metadata";
import { Providers } from "@/components/kit/providers";

export async function generateMetadata(): Promise<Metadata> {
  return { metadataBase: new URL(siteUrl), applicationName: config.name, ...(await pageMetadata("/")) };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale, messages } = await getT();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: displayBoot }} />
        <link rel="preload" href="/fonts/atkinson-hyperlegible-next-latin.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <Providers locale={locale} messages={messages}>{children}</Providers>
      </body>
    </html>
  );
}
