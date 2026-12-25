"use client";

import { useActionState } from "react";
import type { Place } from "@/lib/events";
import { type Lang, messages } from "@/lib/i18n";
import { type EmailState, subscribeByEmail } from "./actions";
import { CategoryChoice } from "./category-choice";
import { PlaceSelect } from "./place-select";

const START: EmailState = { email: "", place: "", skipped: [], result: null };

export function EmailForm({ lang, places }: { lang: Lang; places: Place[] }) {
  const t = messages[lang];
  const [state, action, pending] = useActionState(subscribeByEmail, START);
  if (state.result === "sent") return <output>{t.mail.sent}</output>;

  return (
    <form
      className="share"
      action={action}
      aria-busy={pending}
      key={JSON.stringify(state)}
    >
      <input type="hidden" name="lang" value={lang} />
      <label>
        {t.mail.address}
        <input
          type="email"
          name="email"
          autoComplete="email"
          defaultValue={state.email}
          maxLength={254}
          required
        />
      </label>
      <PlaceSelect lang={lang} places={places} value={state.place} />
      <CategoryChoice lang={lang} skipped={state.skipped} />
      {state.result && (
        <p className="error" role="alert">
          {t.mail.errors[state.result]}
        </p>
      )}
      <button type="submit" className="primary" disabled={pending}>
        {pending ? t.working : t.mail.subscribe}
      </button>
      <p className="muted small">{t.mail.privacy}</p>
    </form>
  );
}
