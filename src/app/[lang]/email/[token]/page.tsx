import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findPlaces } from "@/lib/events";
import { isLang, localPath, messages } from "@/lib/i18n";
import { findSubscriber } from "@/lib/subscribers";
import { confirmEmail, leaveEmail, saveEmail } from "../../../actions";
import { CategoryChoice } from "../../../category-choice";
import { Footer } from "../../../footer";
import { Header } from "../../../header";
import { PlaceSelect } from "../../../place-select";

export const metadata: Metadata = {
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function ManageEmail({
  params,
  searchParams,
}: PageProps<"/[lang]/email/[token]">) {
  const { lang, token } = await params;
  if (!isLang(lang)) notFound();
  const t = messages[lang];
  const { saved, error } = await searchParams;
  const subscriber = await findSubscriber(token);
  const hidden = (
    <>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="token" value={token} />
    </>
  );
  return (
    <>
      <div className="hero small">
        <Header lang={lang} path={`/email/${token}`} />
        <h1>{t.mail.title}</h1>
      </div>
      <main className="narrow">
        {!subscriber && (
          <>
            <p>{t.mail.expired}</p>
            <a className="button" href={localPath(lang, "/email")}>
              {t.mail.subscribe}
            </a>
          </>
        )}
        {subscriber && !subscriber.confirmed && (
          <form className="share" action={confirmEmail}>
            {hidden}
            <p>{t.mail.confirmHelp(subscriber.email)}</p>
            <button type="submit" className="primary">
              {t.mail.confirm}
            </button>
          </form>
        )}
        {subscriber?.confirmed && (
          <>
            <p>{t.mail.active(subscriber.email)}</p>
            <form className="share" action={saveEmail}>
              {hidden}
              <PlaceSelect
                lang={lang}
                places={await findPlaces()}
                value={subscriber.place}
              />
              <CategoryChoice lang={lang} skipped={subscriber.skipped} />
              {error && (
                <p className="error" role="alert">
                  {t.mail.errors.categories}
                </p>
              )}
              <button type="submit" className="primary">
                {t.mail.save}
              </button>
              {saved && <output>{t.mail.saved}</output>}
            </form>
            <form action={leaveEmail}>
              {hidden}
              <button type="submit" className="button">
                {t.mail.unsubscribe}
              </button>
            </form>
          </>
        )}
      </main>
      <Footer lang={lang} />
    </>
  );
}
