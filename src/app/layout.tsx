import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pleventy · Que faire à Paris ?",
  description:
    "Les événements à Paris ces prochains jours, filtrés par date, prix, âge et distance.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
