import { notFound } from "next/navigation";
import { isLang, messages } from "@/lib/i18n";
import { Footer } from "../../footer";
import { Header } from "../../header";
import { ShareForm } from "../../share-form";

export default async function Share({ params }: PageProps<"/[lang]/share">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = messages[lang];
  return (
    <>
      <div className="hero small">
        <Header lang={lang} path="/share" />
        <h1>{t.share}</h1>
      </div>
      <main className="narrow">
        <p>{t.shareIntro}</p>
        <ShareForm lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
