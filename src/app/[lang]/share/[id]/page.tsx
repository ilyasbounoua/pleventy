import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findSubmission } from "@/lib/community";
import { isLang, messages } from "@/lib/i18n";
import { REJECTIONS } from "@/lib/reviewer";
import { Footer } from "../../../footer";
import { Header } from "../../../header";

export const metadata: Metadata = {
  title: "Pleventy",
  robots: { index: false },
};

export default async function Submission({
  params,
}: PageProps<"/[lang]/share/[id]">) {
  const { lang, id } = await params;
  const submission = isLang(lang) ? await findSubmission(id) : undefined;
  if (!isLang(lang) || !submission) notFound();
  const t = messages[lang];
  const { reason } = submission;
  const rejection = REJECTIONS.find((name) => name === reason);
  return (
    <>
      <div className="hero small">
        <Header lang={lang} path={`/share/${id}`} />
        <h1>{t.status[submission.status]}</h1>
      </div>
      <main className="narrow">
        <p>{submission.title}</p>
        {submission.status === "rejected" && (
          <p>{rejection ? t.rejections[rejection] : reason}</p>
        )}
        <p>{t.statusHelp}</p>
      </main>
      <Footer lang={lang} />
    </>
  );
}
