"use client";

import type { Place } from "@/lib/events";
import { type Lang, localPath, messages } from "@/lib/i18n";
import { mergeSearch, parseSearch } from "@/lib/search";

export function SearchBox({
  lang,
  q,
  current,
  places,
  today,
}: {
  lang: Lang;
  q: string;
  current: Record<string, string>;
  places: Place[];
  today: string;
}) {
  const t = messages[lang];

  function search(text: string) {
    const found = parseSearch(text, today, places);
    const query = new URLSearchParams(mergeSearch(current, found, today));
    window.location.assign(`${localPath(lang)}?${query}`);
  }

  return (
    <search>
      <form
        className="search"
        onSubmit={(event) => {
          event.preventDefault();
          search(String(new FormData(event.currentTarget).get("q")));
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
