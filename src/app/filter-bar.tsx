"use client";

import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { CATEGORIES } from "@/lib/categories";
import type { Place } from "@/lib/events";
import { countActive, type Filters } from "@/lib/filters";
import { type Lang, localPath, messages } from "@/lib/i18n";

import { savePlace } from "./actions";
import { Dropdown } from "./dropdown";
import { PlacePicker } from "./place-picker";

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
  const [open, setOpen] = useState(false);
  const active = countActive(filters, today);
  const [showMore] = useState(filters.kind !== null);
  const located = "lat" in location;
  const { categories } = filters;
  const chosen =
    categories.length === 0
      ? t.allCategories
      : categories.length === 1
        ? t.categories[categories[0]]
        : t.chosen(categories.length);

  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(newLocation: Location) {
    clearTimeout(timer.current);
    if (!form.current) return;
    const query = new URLSearchParams();
    const data = new FormData(form.current);
    const values = {
      ...Object.fromEntries(data),
      categories: data.getAll("categories").join(","),
    };
    for (const [key, value] of Object.entries({ ...values, ...newLocation })) {
      if (typeof value === "string" && value) query.set(key, value);
    }
    if ("place" in newLocation) query.delete("radius");
    startTransition(() =>
      router.replace(`${localPath(lang)}?${query}`, { scroll: false }),
    );
    const results = document.getElementById("results");
    if (results && results.getBoundingClientRect().top < 0) {
      results.scrollIntoView();
    }
  }

  function clearCategories() {
    const boxes =
      form.current?.querySelectorAll<HTMLInputElement>("[name=categories]");
    for (const box of boxes ?? []) box.checked = false;
    apply(location);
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
      savePlace(value).catch(() => {});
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
      id="filters"
      className={open ? "filters open" : "filters"}
      ref={form}
      aria-busy={pending}
      onChange={handleChange}
      onSubmit={(event) => {
        event.preventDefault();
        apply(location);
      }}
    >
      <input type="hidden" name="q" defaultValue={filters.q} />
      <button
        type="button"
        className="toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal aria-hidden="true" />
        {active > 0 ? t.activeFilters(active) : t.filters}
        <ChevronDown aria-hidden="true" />
      </button>
      <div className="place">
        <div className="field">
          <span>{t.place}</span>
          <PlacePicker
            lang={lang}
            options={[
              { value: "", label: t.everywhere },
              { value: HERE, label: t.nearMe },
              ...places,
            ]}
            value={located ? HERE : location.place}
            onSelect={changeLocation}
          />
        </div>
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
      </div>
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
      <div className="field">
        <span>{t.category}</span>
        <Dropdown
          className="categories"
          label={`${t.category} : ${chosen}`}
          summary={<span>{chosen}</span>}
        >
          {CATEGORIES.map((category) => (
            <label key={category}>
              <input
                type="checkbox"
                name="categories"
                value={category}
                defaultChecked={categories.includes(category)}
              />
              {t.categories[category]}
            </label>
          ))}
          <button type="button" onClick={clearCategories}>
            {t.clear}
          </button>
        </Dropdown>
      </div>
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
      <details className="more" open={showMore}>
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
