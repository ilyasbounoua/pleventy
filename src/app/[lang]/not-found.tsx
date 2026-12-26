"use client";

import { useParams } from "next/navigation";
import { localPath, messages, readLang } from "@/lib/i18n";
import { MessagePage } from "../message-page";

export default function NotFound() {
  const lang = readLang(useParams().lang);
  const { errors } = messages[lang];
  return (
    <>
      <title>{`${errors.notFound} · Pleventy`}</title>
      <MessagePage
        lang={lang}
        code={404}
        title={errors.notFound}
        help={errors.notFoundHelp}
      >
        <a className="button primary" href={localPath(lang)}>
          {errors.home}
        </a>
      </MessagePage>
    </>
  );
}
