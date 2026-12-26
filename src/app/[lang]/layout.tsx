import type { Metadata } from "next";
import { Gabarito } from "next/font/google";
import { cookies } from "next/headers";
import { messages, readLang } from "@/lib/i18n";
import { SITE_URL } from "@/lib/seo";
import { TopButton } from "../top-button";
import { VisitorCount } from "../visitor-count";
import "../globals.css";

const font = Gabarito({ subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  icons: "/macaw.svg",
  verification: { google: "HJPcxoO9gST5bteVKJQBkXVmK6wA_pi82BfR2DyMFA4" },
};

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const lang = readLang((await params).lang);
  const theme = (await cookies()).get("theme")?.value;
  return (
    <html
      lang={lang}
      data-theme={theme === "dark" || theme === "light" ? theme : undefined}
    >
      <body className={font.className}>
        {children}
        <TopButton label={messages[lang].backToTop} />
        <VisitorCount />
      </body>
    </html>
  );
}
