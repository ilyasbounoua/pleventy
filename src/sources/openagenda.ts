import type { Category } from "../lib/categories.ts";
import { parsePlace, parsePrice, parseSessions } from "../lib/parse.ts";
import { simplify } from "../lib/places.ts";
import type { PriceType, Source, SourceEvent } from "./types.ts";

const RECORDS_URL =
  "https://data.iledefrance.fr/api/explore/v2.1/catalog/datasets/evenements-publics-cibul/records";
const TOWNS_URL =
  "https://geo.api.gouv.fr/communes?codeRegion=11&fields=nom,codesPostaux";
const PAGE_SIZE = 100;
const PARALLEL_PAGES = 4;
const MAX_AGE = 99;

const FIELDS = [
  "uid",
  "canonicalurl",
  "title_fr",
  "description_fr",
  "conditions_fr",
  "keywords_fr",
  "timings",
  "location_name",
  "location_address",
  "location_city",
  "location_postalcode",
  "location_coordinates",
  "age_min",
  "age_max",
  "originagenda_title",
  "status",
  "attendancemode",
] as const;

const NOT_EVENTS = {
  agenda:
    /structures d.accueil et d.hébergement|stage permis|semaine du vivant|france travail|france num/i,
  title: /disneyland.*(billet|daté)|\bscolaires?\b|\bwebinaire\b/i,
  conditions: /^(sur )?invitation$/i,
};
const REGION = /^(75|77|78|91|92|93|94|95)\d{3}$/;
const FULL = 5;
const UNAVAILABLE = [3, 4, 6];
const ONLINE = 2;

const TEXT_RULES: [Category, RegExp][] = [
  [
    "music",
    /\b(concerts?|musi(que|cal|caux)\w*|jazz|rock|pop|rap|hip.?hop|electro|électro|techno|house|soul|funk|blues|folk|metal|punk|reggae|opéra|orchestre|symphoni\w+|récital|chorale?s?|chansons?|gospel|tribute|quartet|quintet|trio|jam session|piano|album|tournée|dj|classical|r&b)\b/i,
  ],
  ["festival", /\bfestivals?\b/i],
  [
    "theatre",
    /\b(théâtre|pièce|comédie|tragédie|molière|marionnettes?|conte)\b/i,
  ],
  [
    "comedy",
    /\b(humour|humoriste|stand.?up|one.?(wo)?man.?show|comedy|seul(e)? en scène|café.théâtre|improvisation)\b/i,
  ],
  [
    "dance",
    /\b(dans(e|es|er|eurs?)|ballets?|chorégraph\w+|salsa|bachata|tango)\b/i,
  ],
  ["circus", /\b(cirque|acrobat\w*|clowns?|magi(e|cien|que))\b/i],
  [
    "exhibition",
    /\b(expos?|expositions?|vernissage|photograph\w+|peintures?|galerie)\b/i,
  ],
  ["cinema", /\b(ciné\w*|films?|projection)\b/i],
  [
    "books",
    /\b(livres?|lectures?|littéra\w+|poési\w+|dédicaces?|bibliothèque)\b/i,
  ],
  ["talk", /\b(conférences?|débats?|table ronde|colloque|rencontre avec)\b/i],
  [
    "science",
    /\b(sciences?|scientifique|numérique|planétarium|astronom\w+)\b/i,
  ],
  ["history", /\b(histoire|patrimoine|château|visites? guidées?|monument)\b/i],
  ["workshop", /\b(ateliers?|stages?|initiation|cours)\b/i],
  [
    "sport",
    /\b(match|tournoi|sporti(f|ve)s?|basket\w*|handball|rugby|boxe|yoga)\b/i,
  ],
  ["walk", /\b(randos?|randonnées?|balades?|promenades?|marche)\b/i],
  [
    "nature",
    /\b(nature|jardins?|plantes|biodiversité|forêt|oiseaux|vivant)\b/i,
  ],
  ["food", /\b(dégustations?|gastronomi\w+|cuisine|vins?|brunch)\b/i],
  ["market", /\b(marché de|brocante|vide.grenier|salon d\w+)\b/i],
  [
    "nightlife",
    /\b(clubbing|afterwork|dancefloor|all night|soirée dansante)\b/i,
  ],
  ["kids", /\b(jeune public|enfants?|en famille|tout.petits|contes?)\b/i],
  ["solidarity", /\b(don du sang|solidair\w*|solidarité|bénévol\w*)\b/i],
  ["lgbt", /\b(lgbt\w*|queer|drag)\b/i],
];

const VENUE_RULES: [Category, RegExp][] = [
  ["comedy", /point.virgule|comedy|république|apollo théâtre/i],
  ["theatre", /théâtre|theatre|comédie|comedie/i],
  [
    "music",
    /jazz|sunset|olympia|zenith|zénith|new morning|maroquinerie|bataclan|trianon|cigale|philharmonie|accor arena|la défense arena|élysée montmartre|trabendo|petit bain|point éphémère|supersonic|église|duc des lombards|baiser salé/i,
  ],
  ["exhibition", /galerie|musée/i],
];

type OpenAgendaRecord = {
  uid: string;
  canonicalurl: string | null;
  title_fr: string | null;
  description_fr: string | null;
  conditions_fr: string | null;
  keywords_fr: string[] | null;
  timings: string | null;
  location_name: string | null;
  location_address: string | null;
  location_city: string | null;
  location_postalcode: string | null;
  location_coordinates: { lat: number; lon: number } | null;
  age_min: number | null;
  age_max: number | null;
  originagenda_title: string | null;
  status: string | null;
  attendancemode: string | null;
};

type Town = { nom: string; codesPostaux: string[] };
type FindTown = (name: string, postalCode: string) => string | null;

function readId(json: string | null): number | null {
  return json ? (JSON.parse(json).id ?? null) : null;
}

function isEvent(record: OpenAgendaRecord) {
  return (
    /^https?:\/\//.test(record.canonicalurl ?? "") &&
    REGION.test(record.location_postalcode ?? "") &&
    !NOT_EVENTS.agenda.test(record.originagenda_title ?? "") &&
    !NOT_EVENTS.title.test(
      [record.title_fr, ...(record.keywords_fr ?? [])].join(" "),
    ) &&
    !NOT_EVENTS.conditions.test(record.conditions_fr?.trim() ?? "") &&
    !UNAVAILABLE.includes(readId(record.status) ?? 0) &&
    readId(record.attendancemode) !== ONLINE
  );
}

function townKey(name: string) {
  return simplify(name)
    .replace(/\bcedex\b.*/, "")
    .replace(/\bste\b/g, "sainte")
    .replace(/\bst\b/g, "saint")
    .trim();
}

export function readPosition(position: { lat: number; lon: number } | null) {
  const isInRegion =
    position !== null &&
    position.lat > 48.1 &&
    position.lat < 49.25 &&
    position.lon > 1.4 &&
    position.lon < 3.6;
  return isInRegion
    ? { lat: position.lat, lon: position.lon }
    : { lat: null, lon: null };
}

export function createTownFinder(towns: Town[]): FindTown {
  const byName = new Map(towns.map(({ nom }) => [townKey(nom), nom]));
  return (name, postalCode) => {
    const found = byName.get(townKey(name));
    if (found) return found;
    const candidates = towns.filter(({ codesPostaux }) =>
      codesPostaux.includes(postalCode),
    );
    return candidates.length === 1 ? candidates[0].nom : null;
  };
}

export function inferCategories(text: string, venue: string): Category[] {
  const match = (rules: [Category, RegExp][], value: string) =>
    rules.filter(([, rule]) => rule.test(value)).map(([name]) => name);
  const found = match(TEXT_RULES, text.replaceAll("’", "'"));
  if (found.length > 0) return found.slice(0, 3);
  const guessed = match(VENUE_RULES, venue).slice(0, 1);
  return guessed.length > 0 ? guessed : ["other"];
}

export function readConditions(text: string | null) {
  const amounts = parsePrice(text);
  const free = /gratuit|entrée libre|accès libre|don du sang/i.test(text ?? "");
  let priceType: PriceType = "unknown";
  if (amounts.max !== null && amounts.max > 0) priceType = "paid";
  else if (free || amounts.max === 0) priceType = "free";
  const from = /^à partir de/i.test(text ?? "");
  return {
    priceType,
    priceMin: priceType === "free" ? 0 : amounts.min,
    priceMax: priceType === "free" ? 0 : from ? null : amounts.max,
  };
}

function toEvent(
  record: OpenAgendaRecord,
  findTown: FindTown,
  now: string,
): SourceEvent {
  const timings: { begin: string; end: string }[] = JSON.parse(
    record.timings ?? "[]",
  );
  const sessions = parseSessions(
    timings
      .filter(({ end }) => end.slice(0, 19) >= now)
      .map(({ begin, end }) => `${begin}_${end}`)
      .join(";"),
  );
  const days = sessions.map(({ startsAt }) => startsAt.slice(0, 10)).sort();
  const postalCode = record.location_postalcode ?? "";
  const town = findTown(record.location_city ?? "", postalCode);
  const title = (record.title_fr ?? "").trim();
  const text = [title, record.description_fr, ...(record.keywords_fr ?? [])];
  const maxAge = record.age_max;

  return {
    sourceId: record.uid,
    url: record.canonicalurl ?? "",
    title,
    summary: record.description_fr,
    venue: record.location_name,
    address: record.location_address,
    ...parsePlace(postalCode, town),
    ...readPosition(record.location_coordinates),
    startDate: days[0] ?? "",
    endDate: days.at(-1) ?? "",
    sessions,
    ...readConditions(record.conditions_fr),
    priceText: record.conditions_fr,
    ageMin: record.age_min,
    ageMax: maxAge !== null && maxAge >= MAX_AGE ? null : maxAge,
    audienceText: null,
    categories: inferCategories(text.join(" "), record.location_name ?? ""),
    soldOut: readId(record.status) === FULL,
  };
}

export function mergeRepeats(events: SourceEvent[]): SourceEvent[] {
  const merged = new Map<string, SourceEvent>();
  for (const event of events) {
    const key = [event.title, event.venue ?? "", event.postalCode ?? ""]
      .map(simplify)
      .join("|");
    const first = merged.get(key);
    if (!first) {
      merged.set(key, event);
      continue;
    }
    const sessions = new Map(
      [...first.sessions, ...event.sessions].map((session) => [
        session.startsAt,
        session,
      ]),
    );
    merged.set(key, {
      ...first,
      sessions: [...sessions.values()],
      startDate:
        first.startDate < event.startDate ? first.startDate : event.startDate,
      endDate: first.endDate > event.endDate ? first.endDate : event.endDate,
      priceType:
        first.priceType === "unknown" ? event.priceType : first.priceType,
      priceMin: first.priceMin ?? event.priceMin,
      priceMax: first.priceMax ?? event.priceMax,
      soldOut: first.soldOut && event.soldOut,
    });
  }
  return [...merged.values()];
}

async function readJson(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

async function fetchRecords() {
  const today = new Date().toISOString().slice(0, 10);
  const readPage = async (offset: number) => {
    const params = new URLSearchParams({
      select: FIELDS.join(","),
      where: `lastdate_end >= date'${today}'`,
      order_by: "uid",
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    return readJson(`${RECORDS_URL}?${params}`);
  };
  const first = await readPage(0);
  const records: OpenAgendaRecord[] = first.results;
  const offsets: number[] = [];
  for (let at = PAGE_SIZE; at < first.total_count; at += PAGE_SIZE) {
    offsets.push(at);
  }
  await Promise.all(
    Array.from({ length: PARALLEL_PAGES }, async () => {
      for (let at = offsets.shift(); at !== undefined; at = offsets.shift()) {
        records.push(...(await readPage(at)).results);
      }
    }),
  );
  return [
    ...new Map(records.map((record) => [record.uid, record])).values(),
  ].sort((a, b) => Number(a.uid) - Number(b.uid));
}

export const openAgenda: Source = {
  id: "openagenda-idf",
  timezone: "Europe/Paris",
  async fetchEvents() {
    const [records, towns] = await Promise.all([
      fetchRecords(),
      readJson(TOWNS_URL) as Promise<Town[]>,
    ]);
    const findTown = createTownFinder(towns);
    const now = new Date()
      .toLocaleString("sv-SE", { timeZone: "Europe/Paris" })
      .replace(" ", "T");
    return mergeRepeats(
      records
        .filter(isEvent)
        .map((record) => toEvent(record, findTown, now))
        .filter(({ title, sessions }) => title && sessions.length > 0),
    );
  },
};
