"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { type Category, readSkipped } from "@/lib/categories";
import { reportEvent, saveSubmission } from "@/lib/community";
import { findPlaces } from "@/lib/events";
import { type Draft, EMPTY_DRAFT, extractDraft } from "@/lib/extract";
import { TIMEZONE } from "@/lib/filters";
import { geocode } from "@/lib/geocode";
import { isLang, localPath } from "@/lib/i18n";
import { createLimiter } from "@/lib/limit";
import { readEmail } from "@/lib/newsletter";
import { checkCity, saveCityRequest } from "@/lib/place-requests";
import { reviewPending } from "@/lib/review-pending";
import { fetchPage, parsePublicUrl } from "@/lib/safe-fetch";
import { type DraftError, parseSubmission } from "@/lib/submission";
import {
  confirmSubscriber,
  subscribe,
  unsubscribe,
  updateSubscriber,
} from "@/lib/subscribers";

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

export type EmailState = {
  email: string;
  place: string;
  skipped: Category[];
  result: "sent" | "email" | "place" | "categories" | "busy" | "failed" | null;
};

async function readPlace(data: FormData) {
  const place = readField(data, "place");
  if (!place) return null;
  const places = await findPlaces();
  return places.some(({ value }) => value === place) ? place : undefined;
}

function readLang(data: FormData) {
  const lang = readField(data, "lang");
  return isLang(lang) ? lang : "fr";
}

export async function subscribeByEmail(
  _state: EmailState,
  data: FormData,
): Promise<EmailState> {
  const skipped = readSkipped(data.getAll("categories"));
  const fields = {
    skipped: skipped ?? [],
    email: readField(data, "email"),
    place: readField(data, "place"),
  };
  const email = readEmail(fields.email);
  if (!email) return { ...fields, result: "email" };
  const place = await readPlace(data);
  if (place === undefined) return { ...fields, result: "place" };
  if (!skipped) return { ...fields, result: "categories" };
  const result = await subscribe(
    email,
    { lang: readLang(data), place, skipped },
    await readVisitor(),
  );
  return { ...fields, result };
}

function managePath(data: FormData) {
  const token = encodeURIComponent(readField(data, "token"));
  return localPath(readLang(data), `/email/${token}`);
}

export async function confirmEmail(data: FormData) {
  await confirmSubscriber(readField(data, "token"));
  redirect(managePath(data));
}

export async function saveEmail(data: FormData) {
  const place = await readPlace(data);
  const skipped = readSkipped(data.getAll("categories"));
  if (place === undefined) redirect(managePath(data));
  if (!skipped) redirect(`${managePath(data)}?error=1`);
  await updateSubscriber(readField(data, "token"), {
    lang: readLang(data),
    place,
    skipped,
  });
  redirect(`${managePath(data)}?saved=1`);
}

export async function leaveEmail(data: FormData) {
  await unsubscribe(readField(data, "token"));
  redirect(`${localPath(readLang(data), "/email")}?unsubscribed=1`);
}
