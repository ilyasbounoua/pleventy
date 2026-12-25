import type { DetailsRow, EventRow } from "./events.ts";
import { TIMEZONE } from "./filters.ts";
import { type Lang, messages } from "./i18n.ts";

export function createFormatter(lang: Lang) {
  const t = messages[lang];
  const day = new Intl.DateTimeFormat(t.locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TIMEZONE,
  });
  const sessionDay = new Intl.DateTimeFormat(t.locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: TIMEZONE,
  });
  const time = new Intl.DateTimeFormat(t.locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIMEZONE,
  });
  const euro = new Intl.NumberFormat(t.locale, {
    style: "currency",
    currency: "EUR",
    trailingZeroDisplay: "stripIfInteger",
  });
  const kilometres = new Intl.NumberFormat(t.locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return {
    day: (date: Date) => day.format(date),

    distance: (metres: number) => `${kilometres.format(metres / 1000)} km`,

    price({
      priceType,
      priceMin,
      priceMax,
    }: Pick<DetailsRow, "priceType" | "priceMin" | "priceMax">) {
      if (priceType === "free") return t.free;
      if (priceType === "conditional") return t.conditional;
      if (priceMin === null || priceMax === null) {
        return priceType === "paid" ? t.paidUnknown : t.priceUnknown;
      }
      return priceMin === priceMax
        ? euro.format(priceMin)
        : `${euro.format(priceMin)} – ${euro.format(priceMax)}`;
    },

    age({ ageMin, ageMax, audienceText }: EventRow) {
      if (ageMin && ageMax) return t.ageRange(ageMin, ageMax);
      if (ageMin) return t.ageFrom(ageMin);
      if (ageMax) return t.ageUpTo(ageMax);
      if (ageMin === 0) return t.allAges;
      return audienceText ?? t.ageUnknown;
    },

    date({
      nextSession,
      isOneOff,
      startDate,
      endDate,
    }: Pick<DetailsRow, "nextSession" | "isOneOff" | "startDate" | "endDate">) {
      const [start, end] = [startDate, endDate].map((date) =>
        day.format(new Date(`${date}T12:00:00Z`)),
      );
      if (!nextSession) {
        const range = start === end ? start : `${start} → ${end}`;
        return `${range} · ${t.scheduleUnknown}`;
      }
      const hour = time.format(nextSession);
      const next =
        hour === "00:00"
          ? `${sessionDay.format(nextSession)} · ${t.timeUnknown}`
          : `${sessionDay.format(nextSession)}, ${hour}`;
      return isOneOff ? next : `${next} · ${t.until(end)}`;
    },
  };
}
