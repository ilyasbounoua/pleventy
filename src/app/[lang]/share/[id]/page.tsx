import { notFound } from "next/navigation";
import { findSubmission } from "@/lib/community";
import { isLang, messages } from "@/lib/i18n";
import { Header } from "../../../header";

export default async function Submission({
  params,
}: PageProps<"/[lang]/share/[id]">) {
  const { lang, id } = await params;
  const submission = isLang(lang) ? await findSubmission(id) : undefined;
  if (!isLang(lang) || !submission) notFound();
  const t = messages[lang];
  return (
    <>
      <Header lang={lang} path={`/share/${id}`} />
      <main>
        <h1>{t.status[submission.status]}</h1>
        <p>{submission.title}</p>
        {submission.status === "rejected" && <p>{submission.reason}</p>}
        <p>{t.statusHelp}</p>
      </main>
    </>
  );
}
