"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { reportEvent, saveSubmission } from "@/lib/community";
import { type Draft, EMPTY_DRAFT, extractDraft } from "@/lib/extract";
import { TIMEZONE } from "@/lib/filters";
import { geocode } from "@/lib/geocode";
import { isLang, localPath } from "@/lib/i18n";
import { createLimiter } from "@/lib/limit";
import { checkCity, saveCityRequest } from "@/lib/place-requests";
import { reviewPending } from "@/lib/review-pending";
import { fetchPage, parsePublicUrl } from "@/lib/safe-fetch";
import { type DraftError, parseSubmission } from "@/lib/submission";

const PREFERENCE = { maxAge: 60 * 60 * 24 * 365, sameSite: "lax" } as const;

export async function saveTheme(theme: "light" | "dark") {
  (await cookies()).set(
    "theme",
    theme === "dark" ? "dark" : "light",
    PREFERENCE,
  );
}

export async function savePlace(value: string) {
  const place = String(value).slice(0, 100);
  if (place) (await cookies()).set("place", place, PREFERENCE);
  else (await cookies()).delete("place");
}

export type ShareState = {
  url: string;
  draft: Draft | null;
  errors: (DraftError | "link" | "busy")[];
  duplicate?: { title: string; url: string };
};

const allowFetch = createLimiter("fetch", 30, 60_000);

async function readLink(url: string) {
  if (!(await allowFetch("all"))) return "busy";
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
  after(() => reviewPending(saved.id));
  const lang = readField(data, "lang");
  redirect(localPath(isLang(lang) ? lang : "fr", `/share/${saved.id}`));
}

export async function report(id: string) {
  if (/^\d{1,18}$/.test(id)) await reportEvent(id);
}

async function readVisitor() {
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",").at(-1)?.trim() ?? "";
}

export async function checkPlace(value: string, lang: string) {
  return checkCity(
    String(value),
    isLang(lang) ? lang : "fr",
    await readVisitor(),
  );
}

export async function requestPlace(value: string, lang: string) {
  return saveCityRequest(
    String(value),
    isLang(lang) ? lang : "fr",
    await readVisitor(),
  );
}
