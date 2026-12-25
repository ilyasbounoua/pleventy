import { type EventRow, findEvents, findPlaces, TIMEZONE } from "@/lib/events";
import { PAGE_SIZE, parseFilters } from "@/lib/filters";
import { FilterBar } from "./filter-bar";

const sessionFormat = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIMEZONE,
});

const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIMEZONE,
});

const euroFormat = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  trailingZeroDisplay: "stripIfInteger",
});

function formatPrice({ priceType, priceMin, priceMax }: EventRow) {
  if (priceType === "free") return "Gratuit";
  if (priceType === "conditional") return "Gratuit sous condition";
  if (priceMin === null || priceMax === null) {
    return priceType === "paid" ? "Payant, prix inconnu" : "Prix inconnu";
  }
  return priceMin === priceMax
    ? euroFormat.format(priceMin)
    : `${euroFormat.format(priceMin)} – ${euroFormat.format(priceMax)}`;
}

function formatDate({ nextSession, isOneOff, startDate, endDate }: EventRow) {
  const [start, end] = [startDate, endDate].map((date) =>
    dayFormat.format(new Date(`${date}T12:00:00Z`)),
  );
  if (nextSession) {
    const next = sessionFormat
      .format(nextSession)
      .replace(/,? 00:00$/, " · heure à vérifier");
    return isOneOff ? next : `${next} · jusqu'au ${end}`;
  }
  return `${start === end ? start : `${start} → ${end}`} · horaires à vérifier`;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIMEZONE,
  }).format(new Date());
  const filters = parseFilters(params, today);
  const [events, places] = await Promise.all([
    findEvents(filters),
    findPlaces(),
  ]);
  const total = events[0]?.total ?? 0;
  const pageCount = Math.ceil(total / PAGE_SIZE);

  function pageUrl(page: number) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filters, page })) {
      if (value !== null) query.set(key, String(value));
    }
    return `/?${query}`;
  }

  return (
    <main>
      <h1>Pleventy</h1>
      <p>Que faire à Paris ces prochains jours ?</p>

      <FilterBar filters={filters} places={places} today={today} />

      <p>
        {events.length === 0
          ? "Aucun événement trouvé."
          : `${total} événement${total > 1 ? "s" : ""}`}
      </p>

      <ul>
        {events.map((event) => (
          <li key={event.id}>
            <p className="date">{formatDate(event)}</p>
            <h2>
              <a href={event.url} target="_blank" rel="noreferrer">
                {event.title}
              </a>
            </h2>
            {event.summary && <p>{event.summary}</p>}
            <p className="details">
              {[
                formatPrice(event),
                event.audienceText ?? "Âge inconnu",
                event.venue ?? event.address,
                event.distance !== null &&
                  `${(event.distance / 1000).toFixed(1).replace(".", ",")} km`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="checked">
              Source : Ville de Paris, vérifié le{" "}
              {dayFormat.format(event.checkedAt)}
            </p>
          </li>
        ))}
      </ul>

      <nav>
        {filters.page > 1 && (
          <a href={pageUrl(filters.page - 1)}>← Précédent</a>
        )}
        {pageCount > 1 && (
          <span>
            Page {filters.page} sur {pageCount}
          </span>
        )}
        {filters.page < pageCount && (
          <a href={pageUrl(filters.page + 1)}>Suivant →</a>
        )}
      </nav>
    </main>
  );
}
