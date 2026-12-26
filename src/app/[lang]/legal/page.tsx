import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang, messages, readLang } from "@/lib/i18n";
import { CONTACT_URL, legalNotice } from "@/lib/legal";
import { describePage } from "@/lib/seo";
import { Footer } from "../../footer";
import { Header } from "../../header";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/legal">): Promise<Metadata> {
  const lang = readLang((await params).lang);
  const t = messages[lang];
  return describePage({
    lang,
    path: "/legal",
    title: t.legal,
    description: t.legalDescription,
  });
}

export default async function Legal({ params }: PageProps<"/[lang]/legal">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = messages[lang];
  return (
    <>
      <div className="hero small">
        <Header lang={lang} path="/legal" />
        <h1>{t.legal}</h1>
      </div>
      <main className="narrow">
        {legalNotice[lang].map(({ title, paragraphs }) => (
          <section key={title}>
            <h2>{title}</h2>
            {paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </section>
        ))}
        <a className="button primary" href={CONTACT_URL}>
          {t.contact}
        </a>
      </main>
      <Footer lang={lang} />
    </>
  );
}
