import type { Metadata } from "next";
import type { Place } from "./events.ts";
import type { Filters } from "./filters.ts";
import { LANGS, type Lang, localPath, messages } from "./i18n.ts";

export const SITE_URL = "https://pleventy.vercel.app";

const NAME = "Pleventy";

export function siteUrl(lang: Lang, path = "/") {
  return SITE_URL + localPath(lang, path).replace(/^\/$/, "");
}

export function describePage({
  lang,
  title,
  description,
  path = "/",
  query = "",
  isListed = true,
}: {
  lang: Lang;
  title: string;
  description: string;
  path?: string;
  query?: string;
  isListed?: boolean;
}): Metadata {
  const address = (code: Lang) => siteUrl(code, path) + query;
  const image = `${SITE_URL}/og?${new URLSearchParams({ lang, path })}${query.replace("?", "&")}`;
  return {
    title: title.includes(NAME) ? title : `${title} · ${NAME}`,
    description,
    alternates: isListed
      ? {
          canonical: address(lang),
          languages: {
            ...Object.fromEntries(LANGS.map((code) => [code, address(code)])),
            "x-default": address("fr"),
          },
        }
      : undefined,
    robots: isListed ? undefined : { index: false },
    openGraph: {
      title,
      description,
      url: address(lang),
      siteName: NAME,
      locale: messages[lang].locale.replace("-", "_"),
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export function describeSearch(
  lang: Lang,
  { place, q, lat, categories }: Filters,
  places: Place[],
): Metadata {
  const t = messages[lang];
  const city = places.find(({ value }) => value === place)?.label ?? null;
  const [category] = categories.length === 1 ? categories : [];
  const label = category && t.categories[category];
  const query = new URLSearchParams({
    ...(place && city && { place }),
    ...(category && { categories: category }),
  });
  return describePage({
    lang,
    title: label
      ? t.categoryTitle(label, city)
      : city
        ? t.cityTitle(city)
        : t.metaTitle,
    description: label
      ? t.categoryDescription(label, city)
      : city
        ? t.cityDescription(city)
        : t.metaDescription,
    query: query.size > 0 ? `?${query}` : "",
    isListed: !q && lat === null && (place === null || city !== null),
  });
}
