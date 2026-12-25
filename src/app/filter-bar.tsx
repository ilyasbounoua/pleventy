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

type Location = { place: string } | { lat: string; lon: string };

const HERE = "here";

export function FilterBar({
  filters,
  places,
  today,
}: {
  filters: Filters;
  places: Place[];
  today: string;
}) {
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
    startTransition(() => router.replace(`/?${query}`, { scroll: false }));
  }

  function handleChange(event: ChangeEvent<HTMLFormElement>) {
    const from = form.current?.elements.namedItem("from") as HTMLInputElement;
    const to = form.current?.elements.namedItem("to") as HTMLInputElement;
    if (from.value && to.value && to.value < from.value) {
      if ((event.target as Element) === to) from.value = to.value;
      else to.value = from.value;
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply(location), 400);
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
      setMessage("Localisation indisponible");
      return;
    }
    setMessage("Localisation…");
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
          setMessage("Localisation indisponible");
        }
      },
      { timeout: 10_000 },
    );
  }

  return (
    <form
      ref={form}
      aria-busy={pending}
      onChange={handleChange}
      onSubmit={(event) => {
        event.preventDefault();
        apply(location);
      }}
    >
      <label>
        Lieu
        <select
          value={located ? HERE : location.place}
          onChange={(event) => {
            event.stopPropagation();
            changeLocation(event.target.value);
          }}
        >
          <option value="">Partout</option>
          <option value={HERE}>Autour de moi</option>
          {places.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {located && (
        <label>
          Rayon (km)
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
        Prix min (€)
        <input
          type="number"
          name="priceMin"
          min="0"
          step="any"
          defaultValue={filters.priceMin ?? ""}
        />
      </label>
      <label>
        Prix max (€)
        <input
          type="number"
          name="priceMax"
          min="0"
          step="any"
          defaultValue={filters.priceMax ?? ""}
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
      <output>{message}</output>
    </form>
  );
}
