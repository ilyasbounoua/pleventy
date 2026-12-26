import type { Lang } from "./i18n.ts";

export const REPO_URL = "https://github.com/ilyasbounoua/pleventy";
export const CONTACT_URL = `${REPO_URL}/issues`;

type Section = { title: string; paragraphs: string[] };

const fr: Section[] = [
  {
    title: "Éditeur",
    paragraphs: [
      "Pleventy est édité par Ilyas Bounoua, un particulier, à titre non professionnel. Le site est gratuit, sans publicité et sans compte.",
    ],
  },
  {
    title: "Hébergeur",
    paragraphs: [
      "Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis. privacy@vercel.com, vercel.com.",
      "La base de données est hébergée par Neon à Francfort, en Allemagne.",
    ],
  },
  {
    title: "Cookies",
    paragraphs: [
      "Pleventy n'utilise aucun cookie publicitaire ou de suivi. Deux cookies peuvent être déposés, seulement quand vous faites ces choix :",
      "« theme » retient le thème clair ou sombre, et « place » retient la ville choisie dans la liste. Ils durent un an. Choisir « Partout » efface la ville.",
      "Ces cookies servent uniquement à retenir votre demande : ils ne nécessitent pas de bandeau de consentement.",
    ],
  },
  {
    title: "Données personnelles",
    paragraphs: [
      "Fréquentation : Vercel Web Analytics compte les visites sans cookie. Sont mesurés la page, la ville recherchée, le site d'origine, le pays ou la région et le type d'appareil. Vos recherches et votre position en sont retirées. L'identifiant technique d'un visiteur est supprimé après 24 heures.",
      "« Autour de moi » : votre position, arrondie à une centaine de mètres, sert à trouver les événements proches. Elle apparaît dans l'adresse de la page et n'est pas enregistrée dans notre base.",
      "Demandes de ville : pour éviter les abus, une empreinte de votre adresse IP est gardée deux jours au maximum. L'adresse elle-même n'est pas enregistrée dans notre base.",
      "Événements partagés : le lien et les informations de l'événement sont enregistrés et publiés après vérification automatique. N'y mettez pas de données privées.",
      "Prestataires : Vercel (hébergement), Neon (base de données), Cloudflare (vérification des événements partagés), OpenFreeMap (fond de carte, qui reçoit votre adresse IP), Base Adresse Nationale (adresse des événements partagés) et Open-Meteo (villes demandées). Certains sont situés hors de l'Union européenne.",
      "Ces traitements reposent sur notre intérêt légitime à faire fonctionner et protéger le site. Vous pouvez demander l'accès à vos données, leur correction ou leur suppression, ou vous opposer à leur utilisation, avec le lien de contact ci-dessous. Vous pouvez aussi saisir la CNIL (cnil.fr).",
    ],
  },
  {
    title: "Droits d'auteur et réutilisation",
    paragraphs: [
      "Le code et le graphisme de Pleventy sont sous licence AGPL-3.0 : vous pouvez les réutiliser en respectant cette licence.",
      "Les événements viennent de données ouvertes. Chaque source garde sa licence (ODbL ou Licence Ouverte), indiquée sur la page Sources : citez la source si vous les réutilisez.",
      "Les titres et descriptions restent la propriété de leurs auteurs. Pleventy affiche un court extrait et renvoie vers la page d'origine.",
    ],
  },
  {
    title: "Signaler un problème",
    paragraphs: [
      "Pour faire corriger ou retirer un contenu, signaler un contenu illicite ou exercer vos droits, utilisez le lien de contact ci-dessous. Les messages y sont publics : n'y écrivez pas d'informations privées.",
      "Les informations sont fournies par des tiers et peuvent changer. Vérifiez toujours la date, le lieu et le prix sur la page de l'organisateur.",
    ],
  },
];

const en: Section[] = [
  {
    title: "Publisher",
    paragraphs: [
      "Pleventy is published by Ilyas Bounoua, a private individual, on a non-professional basis. The site is free, with no ads and no account.",
    ],
  },
  {
    title: "Host",
    paragraphs: [
      "Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, United States. privacy@vercel.com, vercel.com.",
      "The database is hosted by Neon in Frankfurt, Germany.",
    ],
  },
  {
    title: "Cookies",
    paragraphs: [
      "Pleventy uses no advertising or tracking cookies. Two cookies may be set, only when you make these choices:",
      "“theme” remembers the light or dark theme, and “place” remembers the city picked in the list. They last one year. Picking “Everywhere” deletes the city.",
      "These cookies only remember what you asked for, so they need no consent banner.",
    ],
  },
  {
    title: "Personal data",
    paragraphs: [
      "Visits: Vercel Web Analytics counts visits without cookies. It measures the page, the city looked up, the referring site, the country or region and the type of device. Your searches and your position are removed. A visitor's technical identifier is deleted after 24 hours.",
      "“Near me”: your position, rounded to about a hundred metres, is used to find nearby events. It appears in the page address and is not saved in our database.",
      "City requests: to prevent abuse, a fingerprint of your IP address is kept for two days at most. The address itself is not saved in our database.",
      "Shared events: the link and the event details are saved, and published after an automatic review. Do not include private data.",
      "Providers: Vercel (hosting), Neon (database), Cloudflare (review of shared events), OpenFreeMap (background map, which receives your IP address), Base Adresse Nationale (addresses of shared events) and Open-Meteo (requested cities). Some are located outside the European Union.",
      "This processing relies on our legitimate interest in running and protecting the site. You can ask to access, correct or delete your data, or object to its use, through the contact link below. You can also contact the French data protection authority (cnil.fr).",
    ],
  },
  {
    title: "Copyright and reuse",
    paragraphs: [
      "Pleventy's code and artwork are under the AGPL-3.0 licence: you can reuse them under its terms.",
      "Events come from open data. Each source keeps its licence (ODbL or Licence Ouverte), shown on the Sources page: credit the source if you reuse them.",
      "Titles and descriptions belong to their authors. Pleventy shows a short extract and links to the original page.",
    ],
  },
  {
    title: "Report a problem",
    paragraphs: [
      "To have content corrected or removed, report illegal content or exercise your rights, use the contact link below. Messages there are public: do not include private information.",
      "Information comes from third parties and may change. Always check the date, place and price on the organiser's page.",
    ],
  },
];

export const legalNotice: Record<Lang, Section[]> = { fr, en };
