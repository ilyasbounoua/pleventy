"use client";

import { messages } from "@/lib/i18n";
import "./globals.css";

export default function GlobalError({ retry }: { retry: () => void }) {
  const { errors } = messages.fr;
  return (
    <html lang="fr">
      <body>
        <title>{errors.failed}</title>
        <main className="message">
          <div>
            <h1>{errors.failed}</h1>
            <p>{errors.failedHelp}</p>
            <p className="actions">
              <button type="button" className="primary" onClick={() => retry()}>
                {errors.retry}
              </button>
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
