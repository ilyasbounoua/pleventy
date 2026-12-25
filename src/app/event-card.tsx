import type { EventRow } from "@/lib/events";
import { createFormatter } from "@/lib/format";
import { type Lang, messages } from "@/lib/i18n";
import { illustration } from "@/lib/illustration";
import { ReportButton } from "./report-button";

const TONES = 4;

export function EventCard({ lang, event }: { lang: Lang; event: EventRow }) {
  const t = messages[lang];
  const format = createFormatter(lang);
  const checked = format.day(event.checkedAt);
  const place = event.venue ?? event.address;
  return (
    <li className="card">
      <svg
        className={`picture tone${Number(event.id) % TONES}`}
        viewBox="0 0 300 130"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d={illustration(event.tags)} fillRule="evenodd" />
      </svg>
      <div className="content">
        <p className="date">{format.date(event)}</p>
        <h2 lang="fr">
          <a href={event.url} target="_blank" rel="noreferrer">
            {event.title}
          </a>
        </h2>
        {event.summary && (
          <p className="summary" lang="fr">
            {event.summary}
          </p>
        )}
        {place && (
          <p className="muted">
            {place}
            {event.distance !== null && ` · ${format.distance(event.distance)}`}
          </p>
        )}
        <p>
          <strong>{format.price(event)}</strong> · {format.age(event)}
        </p>
        <p className="muted small">
          {event.source === "community"
            ? t.communitySource(checked)
            : t.source(checked)}
        </p>
        {event.source === "community" && (
          <ReportButton id={event.id} label={t.report} done={t.reported} />
        )}
      </div>
    </li>
  );
}
