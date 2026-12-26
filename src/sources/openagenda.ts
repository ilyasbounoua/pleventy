import type { Category } from "../lib/categories.ts";
import { parsePlace, parsePrice, parseSessions } from "../lib/parse.ts";
import { simplify } from "../lib/places.ts";
import type { PriceType, Source, SourceEvent } from "./types.ts";

type Bounds = { south: number; north: number; west: number; east: number };

type Area = {
  id: string;
  dataset: string;
  towns: string;
  postalCodes: RegExp;
  bounds: Bounds;
  centers?: [lon: number, lat: number][];
};

const TOWNS_URL = "https://geo.api.gouv.fr/communes?fields=nom,codesPostaux";
const RADIUS = "20km";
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
const FULL = 5;
const UNAVAILABLE = [3, 4, 6];
const ONLINE = 2;

const TEXT_RULES: [Category, RegExp][] = [
  [
    "music",
    /\b(concerts?|musi(que|cal|caux)\w*|jazz|rock|pop|rap|hip.?hop|electro|électro|techno|house|soul|funk|blues|folk|metal|punk|reggae|opéra|orchestre|symphoni\w+|récital|chorale?s?|chansons?|gospel|tribute|quartet|quintet|trio|jam session|piano|album|dj|classical|r&b)\b/i,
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

function isEvent(record: OpenAgendaRecord, postalCodes: RegExp) {
  return (
    /^https?:\/\//.test(record.canonicalurl ?? "") &&
    postalCodes.test(record.location_postalcode ?? "") &&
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

export function readPosition(
  position: { lat: number; lon: number } | null,
  { south, north, west, east }: Bounds,
) {
  const isInArea =
    position !== null &&
    position.lat > south &&
    position.lat < north &&
    position.lon > west &&
    position.lon < east;
  return isInArea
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
  const plain = text.replaceAll("’", "'");
  const found = TEXT_RULES.map(([name, rule]) => ({
    name,
    at: plain.search(rule),
  }))
    .filter(({ at }) => at >= 0)
    .toSorted((a, b) => a.at - b.at)
    .map(({ name }) => name);
  if (found.length > 0) return found.slice(0, 3);
  const byVenue = VENUE_RULES.find(([, rule]) => rule.test(venue));
  if (byVenue) return [byVenue[0]];
  return [/\btournée\b/i.test(plain) ? "music" : "other"];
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
  bounds: Bounds,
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
  const text = [...(record.keywords_fr ?? []), title, record.description_fr];
  const maxAge = record.age_max;

  return {
    sourceId: record.uid,
    url: record.canonicalurl ?? "",
    title,
    summary: record.description_fr,
    venue: record.location_name,
    address: record.location_address,
    ...parsePlace(postalCode, town),
    ...readPosition(record.location_coordinates, bounds),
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
  const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

async function fetchRecords({ dataset, centers = [] }: Area) {
  const today = new Date().toISOString().slice(0, 10);
  const near = centers.map(
    ([lon, lat]) =>
      `within_distance(location_coordinates, geom'POINT(${lon} ${lat})', ${RADIUS})`,
  );
  const params = new URLSearchParams({
    select: FIELDS.join(","),
    where: [
      `lastdate_end >= date'${today}'`,
      ...(near.length > 0 ? [`(${near.join(" or ")})`] : []),
    ].join(" and "),
    order_by: "uid",
  });
  const records: OpenAgendaRecord[] = await readJson(
    `${dataset}/exports/json?${params}`,
  );
  return [
    ...new Map(records.map((record) => [record.uid, record])).values(),
  ].sort((a, b) => Number(a.uid) - Number(b.uid));
}

function createOpenAgenda(area: Area): Source {
  return {
    id: area.id,
    timezone: "Europe/Paris",
    async fetchEvents() {
      const [records, towns] = await Promise.all([
        fetchRecords(area),
        readJson(TOWNS_URL + area.towns) as Promise<Town[]>,
      ]);
      const findTown = createTownFinder(towns);
      const now = new Date()
        .toLocaleString("sv-SE", { timeZone: "Europe/Paris" })
        .replace(" ", "T");
      return mergeRepeats(
        records
          .filter((record) => isEvent(record, area.postalCodes))
          .map((record) => toEvent(record, area.bounds, findTown, now))
          .filter(({ title, sessions }) => title && sessions.length > 0),
      );
    },
  };
}

export const openAgendaParis = createOpenAgenda({
  id: "openagenda-idf",
  dataset:
    "https://data.iledefrance.fr/api/explore/v2.1/catalog/datasets/evenements-publics-cibul",
  towns: "&codeRegion=11",
  postalCodes: /^(75|77|78|91|92|93|94|95)\d{3}$/,
  bounds: { south: 48.1, north: 49.25, west: 1.4, east: 3.6 },
});

export const openAgendaCities = createOpenAgenda({
  id: "openagenda-cities",
  dataset:
    "https://public.opendatasoft.com/api/explore/v2.1/catalog/datasets/evenements-publics-openagenda",
  towns: "",
  postalCodes:
    /^(01|13|14|21|27|29|31|33|34|35|37|38|44|59|62|63|67|69|76)\d{3}$/,
  bounds: { south: 42, north: 51.5, west: -5, east: 8.1 },
  centers: [
    [5.3698, 43.2965],
    [4.8357, 45.764],
    [1.4442, 43.6047],
    [-1.5536, 47.2184],
    [-0.5792, 44.8378],
    [3.0573, 50.6292],
    [-1.6778, 48.1173],
    [7.7521, 48.5734],
    [3.8767, 43.6108],
    [1.0993, 49.4431],
    [5.7245, 45.1885],
    [3.087, 45.7772],
    [-4.4861, 48.3904],
    [-0.3707, 49.1829],
    [0.6848, 47.3941],
    [5.0415, 47.322],
  ],
});
