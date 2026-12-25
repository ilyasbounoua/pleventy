import { notFound } from "next/navigation";
import { findPlaces } from "@/lib/events";
import { isLang, messages } from "@/lib/i18n";
import { EMAIL_ENABLED } from "@/lib/mailer";
import { EmailForm } from "../../email-form";
import { Footer } from "../../footer";
import { Header } from "../../header";

export default async function EmailPage({
  params,
  searchParams,
}: PageProps<"/[lang]/email">) {
  const { lang } = await params;
  if (!isLang(lang) || !EMAIL_ENABLED) notFound();
  const t = messages[lang];
  const { unsubscribed } = await searchParams;
  return (
    <>
      <div className="hero small">
        <Header lang={lang} path="/email" />
        <h1>{t.mail.title}</h1>
      </div>
      <main className="narrow">
        {unsubscribed ? (
          <output>{t.mail.unsubscribed}</output>
        ) : (
          <>
            <p>{t.mail.intro}</p>
            <EmailForm lang={lang} places={await findPlaces()} />
          </>
        )}
      </main>
      <Footer lang={lang} />
    </>
  );
}
