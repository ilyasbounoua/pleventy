import { type Lang, localPath, messages } from "@/lib/i18n";

export function Footer({ lang }: { lang: Lang }) {
  const t = messages[lang];
  return (
    <footer>
      <span>{t.license}</span>
      <span>
        {t.mapCredit} <a href="https://openfreemap.org">OpenFreeMap</a>{" "}
        <a href="https://www.openmaptiles.org/">© OpenMapTiles</a>{" "}
        <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
      </span>
      <a href={localPath(lang, "/sources")}>{t.sources}</a>
    </footer>
  );
}
