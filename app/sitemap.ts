import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/plan", "/teacher", "/about"].map((path) => ({ url: `${siteUrl}${path}` }));
}
