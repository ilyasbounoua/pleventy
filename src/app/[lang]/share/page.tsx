import { notFound } from "next/navigation";
import { isLang, messages } from "@/lib/i18n";
import { Header } from "../../header";
import { ShareForm } from "../../share-form";

export default async function Share({ params }: PageProps<"/[lang]/share">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = messages[lang];
  return (
    <>
      <Header lang={lang} path="/share" />
      <main>
        <h1>{t.share}</h1>
        <p>{t.shareIntro}</p>
        <ShareForm lang={lang} />
      </main>
    </>
  );
}
