import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang, messages, readLang } from "@/lib/i18n";
import { describePage } from "@/lib/seo";
import { Footer } from "../../footer";
import { Header } from "../../header";
import { ShareForm } from "../../share-form";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/share">): Promise<Metadata> {
  const lang = readLang((await params).lang);
  const t = messages[lang];
  return describePage({
    lang,
    path: "/share",
    title: t.share,
    description: t.shareIntro,
  });
}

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
