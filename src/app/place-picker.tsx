"use client";

import { useState, useTransition } from "react";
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
  const [answer, setAnswer] = useState("");
  const [pending, startTransition] = useTransition();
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

  function request(name: string) {
    startTransition(async () => {
      const reply = await requestPlace(name, lang).catch(() => null);
      if (reply?.result === "saved") setAnswer(t.placeRequested(reply.name));
      else if (reply?.result === "unknown") setAnswer(t.placeUnknown(name));
      else setAnswer(t.placeFailed);
    });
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
        readOnly={pending}
        autoComplete="off"
        onChange={(event) => {
          event.stopPropagation();
          setSearch(event.target.value);
          setAnswer("");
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
        {missing && <p>{answer || t.placeMissing(missing)}</p>}
        {missing && !answer && (
          <button
            type="button"
            disabled={pending}
            onClick={() => request(missing)}
          >
            {pending ? t.working : t.requestPlace}
          </button>
        )}
      </div>
    </Dropdown>
  );
}
