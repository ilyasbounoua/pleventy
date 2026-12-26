"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { type Direction, SORTS, type Sort } from "@/lib/filters";
import { type Lang, localPath, messages } from "@/lib/i18n";
import { Select } from "./select";

export function SortSelect({
  lang,
  sort,
  direction,
  located,
  query,
}: {
  lang: Lang;
  sort: Sort;
  direction: Direction;
  located: boolean;
  query: string[][];
}) {
  const t = messages[lang];
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(value: string, way: Direction) {
    const search = new URLSearchParams(query);
    search.set("sort", value);
    search.set("direction", way);
    startTransition(() =>
      router.replace(`${localPath(lang)}?${search}`, { scroll: false }),
    );
  }

  return (
    <div className="sort" aria-busy={pending}>
      <label htmlFor="sort">{t.sortBy}</label>
      <Select
        id="sort"
        key={sort}
        name="sort"
        form="filters"
        defaultValue={sort}
        onChange={(event) => change(event.target.value, "asc")}
      >
        {SORTS.filter((name) => name !== "distance" || located).map((name) => (
          <option key={name} value={name}>
            {t.sorts[name]}
          </option>
        ))}
      </Select>
      <input type="hidden" name="direction" form="filters" value={direction} />
      {sort !== "mix" && (
        <button
          type="button"
          title={t.directions[direction]}
          aria-label={t.directions[direction]}
          onClick={() => change(sort, direction === "asc" ? "desc" : "asc")}
        >
          {direction === "asc" ? (
            <ArrowUp aria-hidden="true" />
          ) : (
            <ArrowDown aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}
