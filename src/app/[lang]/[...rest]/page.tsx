import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { messages, readLang } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[...rest]">): Promise<Metadata> {
  const { lang } = await params;
  return { title: messages[readLang(lang)].errors.notFound };
}

export default function Unknown() {
  notFound();
}
