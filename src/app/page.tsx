import { type EventRow, findEvents, TIMEZONE } from "@/lib/events";
import { PAGE_SIZE, parseFilters } from "@/lib/filters";
import { NearMe } from "./near-me";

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

function formatDate({ nextSession, startDate, endDate }: EventRow) {
  if (nextSession) return sessionFormat.format(nextSession);
  const [start, end] = [startDate, endDate].map((date) =>
    dayFormat.format(new Date(`${date}T12:00:00Z`)),
  );
  return `${start === end ? start : `${start} → ${end}`} · horaires à vérifier`;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIMEZONE,
  }).format(new Date());
  const filters = parseFilters(params, today);
  const events = await findEvents(filters);
  const total = events[0]?.total ?? 0;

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

      <form key={JSON.stringify(filters)}>
        <label>
          Du
          <input
            type="date"
            name="from"
            min={today}
            defaultValue={filters.from}
          />
        </label>
        <label>
          Au
          <input type="date" name="to" min={today} defaultValue={filters.to} />
        </label>
        <label>
          Prix max (€)
          <input
            type="number"
            name="price"
            min="0"
            step="any"
            defaultValue={filters.price ?? ""}
          />
        </label>
        <label>
          Âge
          <input
            type="number"
            name="age"
            min="0"
            max="120"
            defaultValue={filters.age ?? ""}
          />
        </label>
        <NearMe lat={filters.lat} lon={filters.lon} radius={filters.radius} />
        <button type="submit">Filtrer</button>
      </form>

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
        {filters.page * PAGE_SIZE < total && (
          <a href={pageUrl(filters.page + 1)}>Suivant →</a>
        )}
      </nav>
    </main>
  );
}
