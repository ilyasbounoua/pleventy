"use client";

import { useParams } from "next/navigation";
import { localPath, messages, readLang } from "@/lib/i18n";
import { MessagePage } from "../message-page";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const lang = readLang(useParams().lang);
  const { errors } = messages[lang];
  return (
    <MessagePage lang={lang} title={errors.failed} help={errors.failedHelp}>
      <button type="button" className="primary" onClick={() => retry()}>
        {errors.retry}
      </button>
      <a className="button" href={localPath(lang)}>
        {errors.home}
      </a>
    </MessagePage>
  );
}
