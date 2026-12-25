"use client";

import { useEffect, useState, useTransition } from "react";
import type { Place } from "@/lib/events";
import { type Lang, messages } from "@/lib/i18n";
import type { PlaceAnswer } from "@/lib/place-requests";
import { parsePlaceRequest, searchPlaces } from "@/lib/places";
import { checkPlace, requestPlace } from "./actions";
import { Dropdown } from "./dropdown";

const CHECK_DELAY_MS = 500;

type Answer = { text: string; canRequest: boolean };

function explain(reply: PlaceAnswer | null, search: string, lang: Lang) {
  const t = messages[lang];
  if (reply?.result === "requested") return t.placeAlreadyRequested(reply.name);
  if (reply?.result === "unknown") return t.placeUnknown(search);
  return t.placeFailed;
}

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
  const [answer, setAnswer] = useState<Answer | null>(null);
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

  useEffect(() => {
    if (!missing) return;
    let current = true;
    const timer = setTimeout(async () => {
      const reply = await checkPlace(missing, lang).catch(() => null);
      if (!current) return;
      const t = messages[lang];
      if (reply?.result === "found") {
        setAnswer({ text: t.placeMissing(reply.name), canRequest: true });
      } else {
        setAnswer({ text: explain(reply, missing, lang), canRequest: false });
      }
    }, CHECK_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [missing, lang]);

  function request(name: string) {
    startTransition(async () => {
      const reply = await requestPlace(name, lang).catch(() => null);
      setAnswer({
        text:
          reply?.result === "found"
            ? t.placeRequested(reply.name)
            : explain(reply, name, lang),
        canRequest: false,
      });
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
          setAnswer(null);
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
        {missing && <p>{answer?.text ?? t.checking}</p>}
        {missing && answer?.canRequest && (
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
