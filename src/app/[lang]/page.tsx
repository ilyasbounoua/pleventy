import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { findEvents, findPlaces } from "@/lib/events";
import {
  currentDay,
  PAGE_SIZE,
  parseFilters,
  TIMEZONE,
  withSavedPlace,
} from "@/lib/filters";
import { isLang, localPath, messages } from "@/lib/i18n";
import { describeSearch } from "@/lib/seo";
import { describeEvents } from "@/lib/structured-data";
import { EventCard } from "../event-card";
import { EventMap } from "../event-map";
import { FilterBar } from "../filter-bar";
import { Footer } from "../footer";
import { Header } from "../header";
import { Pagination } from "../pagination";
import { SearchBox } from "../search-box";
import { SortSelect } from "../sort-select";

const ORDERING = ["sort", "direction"];

const loadPlaces = cache(findPlaces);

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return { title: messages.fr.errors.notFound };
  const filters = parseFilters(await searchParams, currentDay(TIMEZONE));
  return describeSearch(lang, filters, await loadPlaces());
}

export default async function Home({
  params,
  searchParams,
}: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = messages[lang];
  const today = currentDay(TIMEZONE);
  const savedPlace = (await cookies()).get("place")?.value;
  const filters = parseFilters(
    withSavedPlace(await searchParams, savedPlace, today),
    today,
  );
  const [events, places] = await Promise.all([
    findEvents(filters),
    loadPlaces(),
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
  const everywhere = new URLSearchParams(
    query.filter(([key]) => !["place", "lat", "lon", "radius"].includes(key)),
  );
  const defaults = parseFilters({}, today);
  const isFiltered = Object.entries(criteria).some(
    ([key, value]) =>
      !ORDERING.includes(key) &&
      String(value) !== String(defaults[key as keyof typeof defaults]),
  );
  const city = places.find(({ value }) => value === filters.place)?.label;
  const heading = city ? t.cityTagline(city) : t.tagline;
  const located = filters.place !== null || filters.lat !== null;

  return (
    <>
      <div className="hero">
        <Header lang={lang} search={current} />
        <h1>{heading}</h1>
        <p>{t.coverage}</p>
        <SearchBox
          lang={lang}
          q={filters.q}
          current={Object.fromEntries(query)}
          places={places}
          today={today}
        />
      </div>
      <main>
        <FilterBar
          lang={lang}
          filters={filters}
          places={places}
          today={today}
        />
        <div className="summary" id="results">
          <output className="count">
            {total === 0 ? t.noEvents : t.events(total)}
          </output>
          {isFiltered && (
            <a className="button" href={`${localPath(lang)}?place=`}>
              {t.clearFilters}
            </a>
          )}
          {total > 1 && (
            <SortSelect
              lang={lang}
              sort={filters.sort}
              direction={filters.direction}
              located={filters.lat !== null}
              query={query}
            />
          )}
        </div>
        {total === 0 && located && (
          <a className="button" href={`${localPath(lang)}?${everywhere}`}>
            {t.searchEverywhere}
          </a>
        )}
        {total > 0 && (
          <div className="results">
            <EventMap
              label={t.map}
              failure={t.mapFailed}
              search={`?${new URLSearchParams([...query.filter(([key]) => !ORDERING.includes(key)), ["lang", lang]])}`}
            />
            <ul>
              {events.map((event) => (
                <EventCard key={event.id} lang={lang} event={event} />
              ))}
            </ul>
          </div>
        )}
        <Pagination
          lang={lang}
          page={page}
          count={Math.ceil(total / PAGE_SIZE)}
          query={query}
        />
      </main>
      <script type="application/ld+json">
        {describeEvents(heading, events)}
      </script>
      <Footer lang={lang} />
    </>
  );
}
