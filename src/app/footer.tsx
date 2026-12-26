import { MAIN_CITIES } from "@/lib/cities";
import { type Lang, localPath, messages } from "@/lib/i18n";
import { REPO_URL } from "@/lib/legal";

export function Footer({ lang }: { lang: Lang }) {
  const t = messages[lang];
  return (
    <footer>
      <nav aria-label={t.cities}>
        {MAIN_CITIES.map((city) => (
          <a
            key={city}
            href={`${localPath(lang)}?${new URLSearchParams({ place: city })}`}
          >
            {city}
          </a>
        ))}
      </nav>
      <div>
        <span>
          {t.createdBy}{" "}
          <a href="https://github.com/ilyasbounoua">Ilyas Bounoua</a>
          {" · "}
          {t.license}
        </span>
        <nav aria-label={t.about}>
          <a href={localPath(lang, "/sources")}>{t.sources}</a>
          <a href={localPath(lang, "/legal")}>{t.legal}</a>
          <a href={REPO_URL}>{t.siteCode}</a>
        </nav>
      </div>
    </footer>
  );
}
