import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { Footer } from "./footer";
import { Header } from "./header";

export function MessagePage({
  lang,
  code,
  title,
  help,
  children,
}: {
  lang: Lang;
  code?: number;
  title: string;
  help: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="hero small">
        <Header lang={lang} />
      </div>
      <main className="message">
        <div>
          {code && <p className="code">{code}</p>}
          <h1>{title}</h1>
          <p>{help}</p>
          <p className="actions">{children}</p>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
