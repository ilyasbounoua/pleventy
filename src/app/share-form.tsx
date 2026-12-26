"use client";

import { useActionState } from "react";
import { CATEGORIES } from "@/lib/categories";
import type { Draft } from "@/lib/extract";
import { type Lang, messages } from "@/lib/i18n";
import { type ShareState, shareEvent } from "./actions";
import { Select } from "./select";

const START: ShareState = { url: "", draft: null, errors: [] };

export function ShareForm({ lang }: { lang: Lang }) {
  const t = messages[lang];
  const [state, action, pending] = useActionState(shareEvent, START);
  const { url, draft, errors, duplicate } = state;

  function field(name: keyof Draft, label: string, props = {}) {
    return (
      <label>
        {label}
        <input name={name} defaultValue={draft?.[name]} {...props} />
      </label>
    );
  }

  return (
    <form
      className="share"
      action={action}
      aria-busy={pending}
      key={JSON.stringify(state)}
    >
      <input type="hidden" name="lang" value={lang} />
      <label>
        {t.link}
        <input
          type="url"
          name="url"
          defaultValue={url}
          readOnly={draft !== null}
          placeholder="https://"
          maxLength={2000}
          required
        />
      </label>

      {draft && (
        <>
          <p>{t.checkDetails}</p>
          {field("title", t.title, { required: true, maxLength: 200 })}
          <label>
            {t.description}
            <textarea
              name="description"
              rows={4}
              maxLength={600}
              defaultValue={draft.description}
            />
          </label>
          <label htmlFor="category">
            {t.shareCategory}
            <Select
              id="category"
              name="category"
              defaultValue={draft.category || "other"}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {t.categories[category]}
                </option>
              ))}
            </Select>
          </label>
          <div className="row">
            {field("start", t.start, {
              type: "datetime-local",
              required: true,
            })}
            {field("end", t.end, { type: "datetime-local" })}
          </div>
          <div className="row">
            {field("venue", t.venue, { required: true, maxLength: 200 })}
            {field("address", t.address, { maxLength: 200 })}
          </div>
          <div className="row">
            {field("postalCode", t.postalCode, {
              required: true,
              pattern: "[0-9]{5}",
              inputMode: "numeric",
            })}
            {field("city", t.city, { required: true, maxLength: 100 })}
          </div>
          <div className="row">
            <label htmlFor="priceType">
              {t.priceType}
              <Select
                id="priceType"
                name="priceType"
                defaultValue={draft.priceType}
              >
                <option value="">{t.priceUnknown}</option>
                <option value="free">{t.free}</option>
                <option value="paid">{t.paid}</option>
              </Select>
            </label>
            {field("priceMin", t.priceMin, {
              type: "number",
              min: 0,
              step: "any",
            })}
            {field("priceMax", t.priceMax, {
              type: "number",
              min: 0,
              step: "any",
            })}
            {field("ageMin", t.ageMin, { type: "number", min: 0, max: 120 })}
            {field("ageMax", t.ageMax, { type: "number", min: 0, max: 120 })}
          </div>
        </>
      )}

      <div role="alert">
        {errors.map((error) => (
          <p key={error} className="error">
            {t.shareErrors[error]}
          </p>
        ))}
        {duplicate && (
          <p className="error">
            {t.existing}{" "}
            <a href={duplicate.url} target="_blank" rel="noreferrer">
              {duplicate.title}
            </a>
          </p>
        )}
      </div>
      <button type="submit" className="primary" disabled={pending}>
        {pending ? t.working : draft ? t.submit : t.prefill}
      </button>
    </form>
  );
}
