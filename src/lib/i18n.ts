export const LANGS = ["fr", "en"] as const;

export type Lang = (typeof LANGS)[number];

export function isLang(value: string): value is Lang {
  return LANGS.includes(value as Lang);
}

export function localPath(lang: Lang, path = "/") {
  if (lang === "fr") return path;
  return path === "/" ? "/en" : `/en${path}`;
}

const fr = {
  locale: "fr-FR",
  metaTitle: "Pleventy · Que faire à Paris ?",
  metaDescription:
    "Les événements à Paris ces prochains jours, filtrés par date, prix, âge et lieu.",
  tagline: "Que faire à Paris ces prochains jours ?",
  otherLang: "English",
  toggleTheme: "Changer de thème",
  place: "Lieu",
  everywhere: "Partout",
  nearMe: "Autour de moi",
  radius: "Rayon (km)",
  from: "Du",
  to: "Au",
  priceMin: "Prix min (€)",
  priceMax: "Prix max (€)",
  age: "Âge",
  moreFilters: "Plus de filtres",
  kind: "Type d'événement",
  kindAll: "Tous",
  kindOneOff: "Ponctuels",
  kindOngoing: "Continus",
  locating: "Localisation…",
  noLocation: "Localisation indisponible",
  noEvents: "Aucun événement trouvé.",
  events: (count: number) => `${count} événement${count > 1 ? "s" : ""}`,
  free: "Gratuit",
  conditional: "Gratuit sous condition",
  paidUnknown: "Payant, prix inconnu",
  priceUnknown: "Prix inconnu",
  ageUnknown: "Âge inconnu",
  allAges: "Tout public",
  ageFrom: (min: number) => `Dès ${min} ans`,
  ageUpTo: (max: number) => `Jusqu'à ${max} ans`,
  ageRange: (min: number, max: number) => `De ${min} à ${max} ans`,
  timeUnknown: "heure à vérifier",
  scheduleUnknown: "horaires à vérifier",
  until: (date: string) => `jusqu'au ${date}`,
  source: (date: string) => `Source : Ville de Paris, vérifié le ${date}`,
  pages: "Pages",
  previous: "Précédent",
  next: "Suivant",
  goToPage: "Aller à la page",
  go: "Aller",
};

const en: typeof fr = {
  locale: "en-GB",
  metaTitle: "Pleventy · What's on in Paris?",
  metaDescription:
    "Events in Paris over the coming days, filtered by date, price, age and place.",
  tagline: "What's on in Paris over the coming days?",
  otherLang: "Français",
  toggleTheme: "Switch theme",
  place: "Place",
  everywhere: "Everywhere",
  nearMe: "Near me",
  radius: "Radius (km)",
  from: "From",
  to: "To",
  priceMin: "Min price (€)",
  priceMax: "Max price (€)",
  age: "Age",
  moreFilters: "More filters",
  kind: "Event type",
  kindAll: "All",
  kindOneOff: "One-off",
  kindOngoing: "Ongoing",
  locating: "Locating…",
  noLocation: "Location unavailable",
  noEvents: "No events found.",
  events: (count) => `${count} event${count === 1 ? "" : "s"}`,
  free: "Free",
  conditional: "Free under conditions",
  paidUnknown: "Paid, price unknown",
  priceUnknown: "Price unknown",
  ageUnknown: "Age unknown",
  allAges: "All ages",
  ageFrom: (min) => `Ages ${min}+`,
  ageUpTo: (max) => `Up to age ${max}`,
  ageRange: (min, max) => `Ages ${min} to ${max}`,
  timeUnknown: "check the time",
  scheduleUnknown: "check the schedule",
  until: (date) => `until ${date}`,
  source: (date) => `Source: Ville de Paris, checked on ${date}`,
  pages: "Pages",
  previous: "Previous",
  next: "Next",
  goToPage: "Go to page",
  go: "Go",
};

export const messages: Record<Lang, typeof fr> = { fr, en };
