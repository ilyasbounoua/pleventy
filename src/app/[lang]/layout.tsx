import type { Metadata } from "next";
import { Gabarito } from "next/font/google";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { isLang, messages } from "@/lib/i18n";
import "../globals.css";

const font = Gabarito({ subsets: ["latin", "latin-ext"] });

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { metaTitle: title, metaDescription: description } = messages[lang];
  return { title, description, icons: "/macaw.svg" };
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const theme = (await cookies()).get("theme")?.value;
  return (
    <html
      lang={lang}
      data-theme={theme === "dark" || theme === "light" ? theme : undefined}
    >
      <body className={font.className}>{children}</body>
    </html>
  );
}
