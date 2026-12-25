import { LANG_NAMES, LANGS, type Lang, localPath, messages } from "@/lib/i18n";
import { ThemeButton } from "./theme-button";

export function Header({
  lang,
  path = "/",
  search = "",
}: {
  lang: Lang;
  path?: string;
  search?: string;
}) {
  const t = messages[lang];
  return (
    <header>
      <a className="brand" href={localPath(lang)}>
        Pleventy
      </a>
      <a className="button primary" href={localPath(lang, "/share")}>
        {t.share}
      </a>
      <details className="lang">
        <summary className="button" aria-label={t.chooseLang}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c3.5 3 3.5 15 0 18M12 3c-3.5 3-3.5 15 0 18" />
          </svg>
          {lang.toUpperCase()}
        </summary>
        <div className="menu">
          {LANGS.map((code) => (
            <a
              key={code}
              href={localPath(code, path) + search}
              hrefLang={code}
              lang={code}
              aria-current={code === lang ? "true" : undefined}
            >
              {LANG_NAMES[code]}
            </a>
          ))}
        </div>
      </details>
      <ThemeButton label={t.toggleTheme} />
    </header>
  );
}
