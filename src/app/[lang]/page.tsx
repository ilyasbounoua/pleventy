import { notFound, redirect } from "next/navigation";
import { findEvents, findPlaces, TIMEZONE } from "@/lib/events";
import { currentDay, PAGE_SIZE, parseFilters } from "@/lib/filters";
import { isLang, localPath, messages } from "@/lib/i18n";
import { EventCard } from "../event-card";
import { EventMap } from "../event-map";
import { FilterBar } from "../filter-bar";
import { Footer } from "../footer";
import { Header } from "../header";
import { Pagination } from "../pagination";

export default async function Home({
  params,
  searchParams,
}: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = messages[lang];
  const today = currentDay(TIMEZONE);
  const filters = parseFilters(await searchParams, today);
  const [events, places] = await Promise.all([
    findEvents(filters),
    findPlaces(),
  ]);

  const { page, ...criteria } = filters;
  const query = Object.entries(criteria).flatMap(([key, value]) =>
    value === null || String(value) === "" ? [] : [[key, String(value)]],
  );
  const search = (target: number) =>
    `?${new URLSearchParams([...query, ["page", String(target)]])}`;

  if (events.length === 0 && page > 1) {
    const [first] = await findEvents({ ...filters, page: 1 });
    const last = Math.max(1, Math.ceil((first?.total ?? 0) / PAGE_SIZE));
    redirect(localPath(lang) + search(last));
  }

  const total = events[0]?.total ?? 0;

  const current = search(page);

  return (
    <>
      <div className="hero">
        <Header lang={lang} search={current} />
        <h1>{t.tagline}</h1>
        <p>{t.coverage}</p>
      </div>
      <main>
        <FilterBar
          lang={lang}
          filters={filters}
          places={places}
          today={today}
        />
        <output className="count">
          {total === 0 ? t.noEvents : t.events(total)}
        </output>
        <div className="results">
          <EventMap
            label={t.map}
            search={`?${new URLSearchParams([...query, ["lang", lang]])}`}
          />
          <ul>
            {events.map((event) => (
              <EventCard key={event.id} lang={lang} event={event} />
            ))}
          </ul>
        </div>
        <Pagination
          lang={lang}
          page={page}
          count={Math.ceil(total / PAGE_SIZE)}
          query={query}
        />
      </main>
      <Footer lang={lang} />
    </>
  );
}
