"use client";

import { useState } from "react";
import { CATEGORIES, type Category } from "@/lib/categories";
import { type Lang, messages } from "@/lib/i18n";

export function CategoryChoice({
  lang,
  skipped,
}: {
  lang: Lang;
  skipped: Category[];
}) {
  const t = messages[lang];
  const [chosen, setChosen] = useState(
    CATEGORIES.filter((category) => !skipped.includes(category)),
  );
  const hasAll = chosen.length === CATEGORIES.length;

  return (
    <fieldset className="choices">
      <legend>{t.mail.categories}</legend>
      {CATEGORIES.map((category) => (
        <label key={category}>
          <input
            type="checkbox"
            name="categories"
            value={category}
            checked={chosen.includes(category)}
            onChange={({ target }) =>
              setChosen(
                target.checked
                  ? [...chosen, category]
                  : chosen.filter((name) => name !== category),
              )
            }
          />
          {t.categories[category]}
        </label>
      ))}
      <button
        type="button"
        onClick={() => setChosen(hasAll ? [] : [...CATEGORIES])}
      >
        {hasAll ? t.mail.untickAll : t.mail.tickAll}
      </button>
    </fieldset>
  );
}
