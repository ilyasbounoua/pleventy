"use client";

import { Analytics } from "@vercel/analytics/next";
import { hideDetails } from "@/lib/visits";

export function VisitorCount() {
  return (
    <Analytics
      beforeSend={(event) => ({ ...event, url: hideDetails(event.url) })}
    />
  );
}
