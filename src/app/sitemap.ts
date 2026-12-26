import type { MetadataRoute } from "next";
import { MAIN_CITIES } from "@/lib/cities";
import { LANGS } from "@/lib/i18n";
import { siteUrl } from "@/lib/seo";

const PATHS = ["/sources", "/share", "/legal"];

export default function sitemap(): MetadataRoute.Sitemap {
  return LANGS.flatMap((lang) => [
    { url: siteUrl(lang), changeFrequency: "daily" as const },
    ...MAIN_CITIES.map((city) => ({
      url: `${siteUrl(lang)}?${new URLSearchParams({ place: city })}`,
      changeFrequency: "daily" as const,
    })),
    ...PATHS.map((path) => ({ url: siteUrl(lang, path) })),
  ]);
}
