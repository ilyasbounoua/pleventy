import { ChevronLeft, ChevronRight } from "lucide-react";
import { type Lang, localPath, messages } from "@/lib/i18n";
import { pageItems } from "@/lib/pagination";

export function Pagination({
  lang,
  page,
  count,
  query,
}: {
  lang: Lang;
  page: number;
  count: number;
  query: string[][];
}) {
  if (count <= 1) return null;
  const t = messages[lang];
  const path = localPath(lang);
  const url = (target: number) =>
    `${path}?${new URLSearchParams([...query, ["page", String(target)]])}`;

  return (
    <nav className="pages" aria-label={t.pages}>
      {page > 1 && (
        <a href={url(page - 1)}>
          <ChevronLeft aria-hidden="true" />
          {t.previous}
        </a>
      )}
      {pageItems(page, count).map((item) =>
        item.type === "gap" ? (
          <span key={`gap-${item.after}`}>…</span>
        ) : (
          <a
            key={item.page}
            href={url(item.page)}
            aria-current={item.page === page ? "page" : undefined}
          >
            {item.page}
          </a>
        ),
      )}
      {page < count && (
        <a href={url(page + 1)}>
          {t.next}
          <ChevronRight aria-hidden="true" />
        </a>
      )}
      <form action={path}>
        {query.map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <label>
          {t.goToPage}
          <input
            key={page}
            type="number"
            name="page"
            min="1"
            max={count}
            defaultValue={page}
            required
          />
        </label>
        <button type="submit">{t.go}</button>
      </form>
    </nav>
  );
}
