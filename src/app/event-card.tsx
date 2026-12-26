import { MapPin, Ticket } from "lucide-react";
import { Fragment } from "react";
import { CATEGORIES } from "@/lib/categories";
import type { EventRow } from "@/lib/events";
import { createFormatter } from "@/lib/format";
import { type Lang, messages } from "@/lib/i18n";
import { COMMUNITY, sourceName } from "@/sources/catalog";
import { CategoryIcon } from "./category-icon";
import { ReportButton } from "./report-button";

const TONES = 4;

export function EventCard({ lang, event }: { lang: Lang; event: EventRow }) {
  const t = messages[lang];
  const format = createFormatter(lang);
  const [category] = event.categories;
  const checked = format.day(event.checkedAt);
  const place = [event.venue ?? event.address, event.city]
    .filter(
      (part, index, [first]) => part && (index === 0 || !first?.includes(part)),
    )
    .join(", ");
  return (
    <li className="card">
      <p className={`band tone${CATEGORIES.indexOf(category) % TONES}`}>
        <CategoryIcon category={category} />
        {t.categories[category]}
      </p>
      <div className="content">
        <p className="date">{format.date(event)}</p>
        <h2 lang="fr">
          <a href={event.url} target="_blank" rel="noreferrer">
            {event.title}
          </a>
        </h2>
        {place && (
          <p className="fact">
            <MapPin aria-hidden="true" />
            <span title={place}>
              {place}
              {event.distance !== null &&
                ` · ${format.distance(event.distance)}`}
            </span>
          </p>
        )}
        <p className="fact">
          <Ticket aria-hidden="true" />
          <span>
            <strong>{event.soldOut ? t.soldOut : format.price(event)}</strong> ·{" "}
            {format.age(event)}
          </span>
        </p>
        {event.summary && (
          <p className="description" lang="fr">
            {event.summary}
          </p>
        )}
        <p className="muted small origin">
          {event.source === COMMUNITY
            ? t.communitySource(checked)
            : t.source(sourceName(event.source), checked)}
          {event.alsoFrom.map(({ source, url }) => (
            <Fragment key={source}>
              {" · "}
              <a href={url} target="_blank" rel="noreferrer">
                {t.alsoOn(sourceName(source))}
              </a>
            </Fragment>
          ))}
        </p>
        {event.source === COMMUNITY && (
          <ReportButton id={event.id} label={t.report} done={t.reported} />
        )}
      </div>
    </li>
  );
}
