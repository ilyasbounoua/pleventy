"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { SORTS, type Sort } from "@/lib/filters";
import { type Lang, localPath, messages } from "@/lib/i18n";

export function SortSelect({
  lang,
  sort,
  located,
  query,
}: {
  lang: Lang;
  sort: Sort;
  located: boolean;
  query: string[][];
}) {
  const t = messages[lang];
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(value: string) {
    const search = new URLSearchParams(query);
    search.set("sort", value);
    startTransition(() =>
      router.replace(`${localPath(lang)}?${search}`, { scroll: false }),
    );
  }

  return (
    <label className="sort" aria-busy={pending}>
      {t.sortBy}
      <select
        key={sort}
        name="sort"
        form="filters"
        defaultValue={sort}
        onChange={(event) => change(event.target.value)}
      >
        {SORTS.filter((name) => name !== "distance" || located).map((name) => (
          <option key={name} value={name}>
            {t.sorts[name]}
          </option>
        ))}
      </select>
    </label>
  );
}
