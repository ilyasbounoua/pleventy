import { type Lang, localPath, messages } from "@/lib/i18n";
import { EMAIL_ENABLED } from "@/lib/mailer";

export function Footer({ lang }: { lang: Lang }) {
  const t = messages[lang];
  return (
    <footer>
      <span>
        {t.createdBy}{" "}
        <a href="https://github.com/ilyasbounoua">Ilyas Bounoua</a>
        {" · "}
        {t.license}
      </span>
      <span>
        {EMAIL_ENABLED && (
          <>
            <a href={localPath(lang, "/email")}>{t.mail.action}</a>
            {" · "}
          </>
        )}
        <a href={localPath(lang, "/sources")}>{t.sources}</a>
      </span>
    </footer>
  );
}
