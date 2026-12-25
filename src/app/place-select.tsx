import type { Place } from "@/lib/events";
import { type Lang, messages } from "@/lib/i18n";

export function PlaceSelect({
  lang,
  places,
  value,
}: {
  lang: Lang;
  places: Place[];
  value: string | null;
}) {
  const t = messages[lang];
  return (
    <label>
      {t.place}
      <select name="place" defaultValue={value ?? ""}>
        <option value="">{t.everywhere}</option>
        {places.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
