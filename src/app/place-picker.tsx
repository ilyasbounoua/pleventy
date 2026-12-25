"use client";

import { useState } from "react";
import type { Place } from "@/lib/events";
import { type Lang, messages } from "@/lib/i18n";
import { parsePlaceRequest, searchPlaces } from "@/lib/places";
import { requestPlace } from "./actions";
import { Dropdown } from "./dropdown";

export function PlacePicker({
  lang,
  options,
  value,
  onSelect,
}: {
  lang: Lang;
  options: Place[];
  value: string;
  onSelect: (value: string) => void;
}) {
  const t = messages[lang];
  const [search, setSearch] = useState("");
  const [requested, setRequested] = useState("");
  const [failed, setFailed] = useState(false);
  const found = search.trim() ? searchPlaces(options, search) : options;
  const current = options.find((option) => option.value === value);
  const label = current?.label ?? value;
  const missing = found.length === 0 ? parsePlaceRequest(search) : null;

  function select(chosen: string, element: Element) {
    const details = element.closest("details");
    if (details) {
      details.open = false;
      details.querySelector("summary")?.focus();
    }
    setSearch("");
    onSelect(chosen);
  }

  async function request(name: string) {
    const saved = await requestPlace(name).catch(() => false);
    setFailed(!saved);
    if (saved) setRequested(name);
  }

  return (
    <Dropdown
      className="picker"
      label={`${t.place} : ${label}`}
      summary={<span>{label}</span>}
    >
      <input
        type="search"
        aria-label={t.searchPlace}
        placeholder={t.searchPlace}
        value={search}
        maxLength={60}
        autoComplete="off"
        onChange={(event) => {
          event.stopPropagation();
          setSearch(event.target.value);
          setFailed(false);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (search.trim() && found[0]) {
            select(found[0].value, event.currentTarget);
          }
        }}
      />
      <div className="options">
        {found.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-current={option.value === value ? "true" : undefined}
            onClick={(event) => select(option.value, event.currentTarget)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="missing" aria-live="polite">
        {found.length === 0 && !missing && <p>{t.noPlace}</p>}
        {missing && missing === requested && <p>{t.placeRequested}</p>}
        {missing && missing !== requested && (
          <>
            <p>{failed ? t.placeFailed : t.placeMissing(missing)}</p>
            <button type="button" onClick={() => request(missing)}>
              {t.requestPlace}
            </button>
          </>
        )}
      </div>
    </Dropdown>
  );
}
