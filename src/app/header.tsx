import { type Lang, localPath, messages } from "@/lib/i18n";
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
  const other = lang === "fr" ? "en" : "fr";
  return (
    <header>
      <a className="brand" href={localPath(lang)}>
        Pleventy
      </a>
      <a
        className="button"
        href={localPath(other, path) + search}
        hrefLang={other}
      >
        <span lang={other}>{t.otherLang}</span>
      </a>
      <ThemeButton label={t.toggleTheme} />
    </header>
  );
}
