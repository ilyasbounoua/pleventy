"use client";

import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import type { Place } from "@/lib/events";
import type { Filters } from "@/lib/filters";
import { type Lang, localPath, messages } from "@/lib/i18n";

type Location = { place: string } | { lat: string; lon: string };

const HERE = "here";

export function FilterBar({
  lang,
  filters,
  places,
  today,
}: {
  lang: Lang;
  filters: Filters;
  places: Place[];
  today: string;
}) {
  const t = messages[lang];
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const locationRequest = useRef(0);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [location, setLocation] = useState<Location>(
    filters.lat !== null && filters.lon !== null
      ? { lat: String(filters.lat), lon: String(filters.lon) }
      : { place: filters.place ?? "" },
  );
  const [showMore] = useState(filters.kind !== null);
  const located = "lat" in location;

  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(newLocation: Location) {
    clearTimeout(timer.current);
    if (!form.current) return;
    const query = new URLSearchParams();
    const values = Object.fromEntries(new FormData(form.current));
    for (const [key, value] of Object.entries({ ...values, ...newLocation })) {
      if (typeof value === "string" && value) query.set(key, value);
    }
    if ("place" in newLocation) query.delete("radius");
    startTransition(() =>
      router.replace(`${localPath(lang)}?${query}`, { scroll: false }),
    );
  }

  function dateInputs() {
    return ["from", "to"].map(
      (name) => form.current?.elements.namedItem(name) as HTMLInputElement,
    );
  }

  function handleChange(event: ChangeEvent<HTMLFormElement>) {
    clearTimeout(timer.current);
    const [from, to] = dateInputs();
    if ([from, to].some(({ value }) => value && value < today)) return;
    const changedTo = (event.target as Element) === to;
    timer.current = setTimeout(() => {
      if (from.value && to.value && to.value < from.value) {
        if (changedTo) from.value = to.value;
        else to.value = from.value;
      }
      apply(location);
    }, 400);
  }

  function replacePastDates() {
    const past = dateInputs().filter(({ value }) => value && value < today);
    if (past.length === 0) return;
    for (const input of past) input.value = today;
    apply(location);
  }

  function changeLocation(value: string) {
    const request = ++locationRequest.current;
    if (value !== HERE) {
      setMessage("");
      setLocation({ place: value });
      apply({ place: value });
      return;
    }
    if (!navigator.geolocation) {
      setMessage(t.noLocation);
      return;
    }
    setMessage(t.locating);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request !== locationRequest.current) return;
        const found = {
          lat: coords.latitude.toFixed(3),
          lon: coords.longitude.toFixed(3),
        };
        setMessage("");
        setLocation(found);
        apply(found);
      },
      () => {
        if (request === locationRequest.current) {
          setMessage(t.noLocation);
        }
      },
      { timeout: 10_000 },
    );
  }

  return (
    <form
      className="filters"
      ref={form}
      aria-busy={pending}
      onChange={handleChange}
      onSubmit={(event) => {
        event.preventDefault();
        apply(location);
      }}
    >
      <label>
        {t.place}
        <select
          value={located ? HERE : location.place}
          onChange={(event) => {
            event.stopPropagation();
            changeLocation(event.target.value);
          }}
        >
          <option value="">{t.everywhere}</option>
          <option value={HERE}>{t.nearMe}</option>
          {places.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {located && (
        <label>
          {t.radius}
          <input
            type="number"
            name="radius"
            min="1"
            max="50"
            defaultValue={filters.radius}
          />
        </label>
      )}
      <label>
        {t.from}
        <input
          type="date"
          name="from"
          onBlur={replacePastDates}
          min={today}
          defaultValue={filters.from}
        />
      </label>
      <label>
        {t.to}
        <input
          type="date"
          name="to"
          onBlur={replacePastDates}
          min={today}
          defaultValue={filters.to}
        />
      </label>
      <label>
        {t.priceMin}
        <input
          type="number"
          name="priceMin"
          min="0"
          step="any"
          defaultValue={filters.priceMin ?? ""}
        />
      </label>
      <label>
        {t.priceMax}
        <input
          type="number"
          name="priceMax"
          min="0"
          step="any"
          defaultValue={filters.priceMax ?? ""}
        />
      </label>
      <label>
        {t.age}
        <input
          type="number"
          name="age"
          min="0"
          max="120"
          defaultValue={filters.age ?? ""}
        />
      </label>
      <details open={showMore}>
        <summary className="button">{t.moreFilters}</summary>
        <fieldset>
          <legend>{t.kind}</legend>
          {[
            { value: "", label: t.kindAll },
            { value: "one-off", label: t.kindOneOff },
            { value: "ongoing", label: t.kindOngoing },
          ].map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio"
                name="kind"
                value={value}
                defaultChecked={value === (filters.kind ?? "")}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </details>
      <output>{message}</output>
    </form>
  );
}
