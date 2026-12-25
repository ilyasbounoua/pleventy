"use client";

import type { Place } from "@/lib/events";
import { type Lang, localPath, messages } from "@/lib/i18n";
import { parseSearch } from "@/lib/search";

export function SearchBox({
  lang,
  q,
  location,
  places,
  today,
}: {
  lang: Lang;
  q: string;
  location: Record<string, string>;
  places: Place[];
  today: string;
}) {
  const t = messages[lang];

  function search(text: string) {
    const { categories, place, ...found } = parseSearch(text, today, places);
    const query = new URLSearchParams(place ? { place } : location);
    for (const [key, value] of Object.entries(found)) {
      if (value !== undefined && value !== "") query.set(key, String(value));
    }
    if (categories.length > 0) query.set("categories", categories.join(","));
    window.location.assign(`${localPath(lang)}?${query}`);
  }

  return (
    <search>
      <form
        className="search"
        onSubmit={(event) => {
          event.preventDefault();
          const text = String(
            new FormData(event.currentTarget).get("q"),
          ).trim();
          if (text) search(text);
          else window.location.assign(localPath(lang));
        }}
      >
        <input
          type="search"
          name="q"
          aria-label={t.search}
          placeholder={t.searchExample}
          defaultValue={q}
          maxLength={100}
        />
        <button type="submit" className="primary">
          {t.search}
        </button>
      </form>
    </search>
  );
}
