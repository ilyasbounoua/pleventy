import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findSourceStats } from "@/lib/events";
import { createFormatter } from "@/lib/format";
import { isLang, localPath, messages, readLang } from "@/lib/i18n";
import { describePage } from "@/lib/seo";
import {
  COMMUNITY,
  EVENT_SOURCES,
  OTHER_SOURCES,
  type SourceInfo,
} from "@/sources/catalog";
import { Footer } from "../../footer";
import { Header } from "../../header";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/sources">): Promise<Metadata> {
  const lang = readLang((await params).lang);
  const t = messages[lang];
  return describePage({
    lang,
    path: "/sources",
    title: t.sources,
    description: t.sourcesIntro,
  });
}

export default async function Sources({
  params,
}: PageProps<"/[lang]/sources">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = messages[lang];
  const format = createFormatter(lang);
  const stats = new Map(
    (await findSourceStats()).map((row) => [row.source, row]),
  );

  function describe(id: string) {
    const found = stats.get(id);
    if (!found) return t.events(0);
    return `${t.events(found.count)} · ${t.checked(format.day(found.checkedAt))}`;
  }

  function name({ url, name, license, licenseUrl }: SourceInfo) {
    return (
      <>
        <h2>
          <a href={url}>{name}</a>
        </h2>
        <p>
          {t.dataLicense} <a href={licenseUrl}>{license}</a>
        </p>
      </>
    );
  }

  return (
    <>
      <div className="hero small">
        <Header lang={lang} path="/sources" />
        <h1>{t.sources}</h1>
      </div>
      <main className="narrow">
        <p>{t.sourcesIntro}</p>
        <ul className="sources">
          {EVENT_SOURCES.map((source) => (
            <li key={source.id} className="card content">
              {name(source)}
              <p className="muted">{describe(source.id)}</p>
            </li>
          ))}
          <li className="card content">
            <h2>{t.community}</h2>
            <p>
              {t.communityHelp}{" "}
              <a href={localPath(lang, "/share")}>{t.share}</a>
            </p>
            <p className="muted">{describe(COMMUNITY)}</p>
          </li>
          {OTHER_SOURCES.map((source) => (
            <li key={source.id} className="card content">
              {name(source)}
              <p className="muted">{t.uses[source.id]}</p>
            </li>
          ))}
        </ul>
      </main>
      <Footer lang={lang} />
    </>
  );
}
