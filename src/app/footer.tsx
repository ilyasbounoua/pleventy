import { type Lang, messages } from "@/lib/i18n";

export function Footer({ lang }: { lang: Lang }) {
  const t = messages[lang];
  return (
    <footer>
      <span>{t.license}</span>
      <a href="https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/">
        {t.data}
      </a>
    </footer>
  );
}
