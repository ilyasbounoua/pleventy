import { notFound, redirect } from "next/navigation";
import { findEvents, findPlaces, TIMEZONE } from "@/lib/events";
import { PAGE_SIZE, parseFilters } from "@/lib/filters";
import { createFormatter } from "@/lib/format";
import { isLang, localPath, messages } from "@/lib/i18n";
import { FilterBar } from "../filter-bar";
import { Header } from "../header";
import { Pagination } from "../pagination";
import { ReportButton } from "../report-button";

export default async function Home({
  params,
  searchParams,
}: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = messages[lang];
  const format = createFormatter(lang);
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIMEZONE,
  }).format(new Date());
  const filters = parseFilters(await searchParams, today);
  const [events, places] = await Promise.all([
    findEvents(filters),
    findPlaces(),
  ]);

  const { page, ...criteria } = filters;
  const query = Object.entries(criteria).flatMap(([key, value]) =>
    value === null ? [] : [[key, String(value)]],
  );
  const search = (target: number) =>
    `?${new URLSearchParams([...query, ["page", String(target)]])}`;

  if (events.length === 0 && page > 1) {
    const [first] = await findEvents({ ...filters, page: 1 });
    const last = Math.max(1, Math.ceil((first?.total ?? 0) / PAGE_SIZE));
    redirect(localPath(lang) + search(last));
  }

  const total = events[0]?.total ?? 0;

  return (
    <>
      <Header lang={lang} search={search(page)} />
      <main>
        <h1>{t.tagline}</h1>
        <FilterBar
          lang={lang}
          filters={filters}
          places={places}
          today={today}
        />
        <p>{total === 0 ? t.noEvents : t.events(total)}</p>
        <ul>
          {events.map((event) => (
            <li key={event.id}>
              <p className="date">{format.date(event)}</p>
              <h2 lang="fr">
                <a href={event.url} target="_blank" rel="noreferrer">
                  {event.title}
                </a>
              </h2>
              {event.summary && <p lang="fr">{event.summary}</p>}
              <p className="details">
                {[
                  format.price(event),
                  format.age(event),
                  event.venue ?? event.address,
                  event.distance !== null && format.distance(event.distance),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {event.source === "community" ? (
                <p className="checked">
                  {t.communitySource(format.day(event.checkedAt))}{" "}
                  <ReportButton
                    id={event.id}
                    label={t.report}
                    done={t.reported}
                  />
                </p>
              ) : (
                <p className="checked">
                  {t.source(format.day(event.checkedAt))}
                </p>
              )}
            </li>
          ))}
        </ul>
        <Pagination
          lang={lang}
          page={page}
          count={Math.ceil(total / PAGE_SIZE)}
          query={query}
        />
      </main>
    </>
  );
}
