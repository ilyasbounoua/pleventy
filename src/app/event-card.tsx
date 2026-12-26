import { Fragment } from "react";
import type { EventRow } from "@/lib/events";
import { createFormatter } from "@/lib/format";
import { type Lang, messages } from "@/lib/i18n";
import { illustration } from "@/lib/illustration";
import { COMMUNITY, sourceName } from "@/sources/catalog";
import { ReportButton } from "./report-button";

const TONES = 4;

export function EventCard({ lang, event }: { lang: Lang; event: EventRow }) {
  const t = messages[lang];
  const format = createFormatter(lang);
  const checked = format.day(event.checkedAt);
  const place = [event.venue ?? event.address, event.city]
    .filter(
      (part, index, [first]) => part && (index === 0 || !first?.includes(part)),
    )
    .join(", ");
  const isTranslated = lang === "en" && event.titleEn !== null;
  const title = isTranslated ? event.titleEn : event.title;
  const summary = isTranslated ? event.summaryEn : event.summary;
  const textLang = isTranslated ? "en" : "fr";
  return (
    <li className="card">
      <svg
        className={`picture tone${Number(event.id) % TONES}`}
        viewBox="0 0 300 130"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d={illustration(event.categories)} fillRule="evenodd" />
      </svg>
      <div className="content">
        <p className="date">{format.date(event)}</p>
        <h2 lang={textLang}>
          <a href={event.url} target="_blank" rel="noreferrer">
            {title}
          </a>
        </h2>
        {summary && (
          <p className="summary" lang={textLang}>
            {summary}
          </p>
        )}
        {place && (
          <p className="muted">
            {place}
            {event.distance !== null && ` · ${format.distance(event.distance)}`}
          </p>
        )}
        <p>
          <strong>{event.soldOut ? t.soldOut : format.price(event)}</strong> ·{" "}
          {format.age(event)}
        </p>
        <p className="muted small">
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
          {isTranslated && ` · ${t.translated(event.title)}`}
        </p>
        {event.source === COMMUNITY && (
          <ReportButton id={event.id} label={t.report} done={t.reported} />
        )}
      </div>
    </li>
  );
}
