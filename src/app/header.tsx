import { Globe } from "lucide-react";
import { LANG_NAMES, LANGS, type Lang, localPath, messages } from "@/lib/i18n";
import { Dropdown } from "./dropdown";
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
        <span className="long">{t.share}</span>
        <span className="short">{t.shareShort}</span>
      </a>
      <Dropdown
        className="lang"
        label={t.chooseLang}
        summary={
          <>
            <Globe aria-hidden="true" />
            {lang.toUpperCase()}
          </>
        }
      >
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
      </Dropdown>
      <ThemeButton label={t.toggleTheme} />
    </header>
  );
}
