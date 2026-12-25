"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { reportEvent, saveSubmission } from "@/lib/community";
import { TIMEZONE } from "@/lib/events";
import { type Draft, EMPTY_DRAFT, extractDraft } from "@/lib/extract";
import { geocode } from "@/lib/geocode";
import { isLang, localPath } from "@/lib/i18n";
import { savePlaceRequest } from "@/lib/place-requests";
import { fetchPage, parsePublicUrl } from "@/lib/safe-fetch";
import { type DraftError, parseSubmission } from "@/lib/submission";

export async function saveTheme(theme: "light" | "dark") {
  (await cookies()).set("theme", theme === "dark" ? "dark" : "light", {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

export type ShareState = {
  url: string;
  draft: Draft | null;
  errors: (DraftError | "link" | "busy")[];
  duplicate?: { title: string; url: string };
};

const FETCHES_PER_MINUTE = 30;
let recentFetches: number[] = [];

async function readLink(url: string) {
  const now = Date.now();
  recentFetches = recentFetches.filter((time) => now - time < 60_000);
  if (recentFetches.length >= FETCHES_PER_MINUTE) return "busy";
  recentFetches.push(now);
  return { html: await fetchPage(url) };
}

function readField(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

export async function shareEvent(
  state: ShareState,
  data: FormData,
): Promise<ShareState> {
  const url = parsePublicUrl(readField(data, "url").trim())?.href;
  if (!url) {
    return { ...state, url: readField(data, "url"), errors: ["link"] };
  }

  if (!data.has("title")) {
    const page = await readLink(url);
    if (page === "busy") return { url, draft: null, errors: ["busy"] };
    if (page.html === null) return { url, draft: null, errors: ["link"] };
    return { url, draft: extractDraft(page.html), errors: [] };
  }

  const draft = Object.fromEntries(
    Object.keys(EMPTY_DRAFT).map((name) => [name, readField(data, name)]),
  ) as Draft;
  const now = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIMEZONE,
    dateStyle: "short",
    timeStyle: "short",
  })
    .format(new Date())
    .replace(" ", "T");
  const parsed = parseSubmission(draft, now);
  if ("errors" in parsed) return { url, draft, errors: parsed.errors };

  const page = await readLink(url);
  if (page === "busy") return { url, draft, errors: ["busy"] };
  if (page.html === null) return { url, draft, errors: ["link"] };

  const { address, postalCode, city } = parsed.value;
  const coordinates = await geocode(address, postalCode, city);
  const saved = await saveSubmission(url, parsed.value, coordinates);
  if (saved.result === "busy") return { url, draft, errors: ["busy"] };
  if (saved.result === "duplicate") {
    return { url, draft, errors: [], duplicate: saved };
  }
  const lang = readField(data, "lang");
  redirect(localPath(isLang(lang) ? lang : "fr", `/share/${saved.id}`));
}

export async function report(id: string) {
  if (/^\d{1,18}$/.test(id)) await reportEvent(id);
}

export async function requestPlace(value: string, lang: string) {
  if (typeof value !== "string") return { result: "unknown" as const };
  const forwarded = (await headers()).get("x-forwarded-for");
  const visitor = forwarded?.split(",").at(-1)?.trim() ?? "";
  return savePlaceRequest(value, isLang(lang) ? lang : "fr", visitor);
}
