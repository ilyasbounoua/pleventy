export type SourceInfo = {
  id: string;
  name: string;
  url: string;
  license: string;
  licenseUrl: string;
};

export const COMMUNITY = "community";

export const EVENT_SOURCES: SourceInfo[] = [
  {
    id: "paris-opendata",
    name: "Ville de Paris, Que faire à Paris",
    url: "https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/",
    license: "ODbL",
    licenseUrl: "https://opendatacommons.org/licenses/odbl/",
  },
  {
    id: "openagenda-idf",
    name: "OpenAgenda, Île-de-France",
    url: "https://data.iledefrance.fr/explore/dataset/evenements-publics-cibul/",
    license: "Licence Ouverte 2.0",
    licenseUrl: "https://www.data.gouv.fr/pages/legal/licences/etalab-2.0",
  },
  {
    id: "openagenda-cities",
    name: "OpenAgenda, France",
    url: "https://public.opendatasoft.com/explore/dataset/evenements-publics-openagenda/",
    license: "Licence Ouverte 1.0",
    licenseUrl:
      "https://www.etalab.gouv.fr/wp-content/uploads/2014/05/Licence_Ouverte.pdf",
  },
];

export const OTHER_SOURCES: (SourceInfo & {
  id: "map" | "addresses" | "cities";
})[] = [
  {
    id: "map",
    name: "OpenStreetMap",
    url: "https://www.openstreetmap.org/copyright",
    license: "ODbL",
    licenseUrl: "https://opendatacommons.org/licenses/odbl/",
  },
  {
    id: "addresses",
    name: "Base Adresse Nationale",
    url: "https://adresse.data.gouv.fr/",
    license: "Licence Ouverte 2.0",
    licenseUrl: "https://www.data.gouv.fr/pages/legal/licences/etalab-2.0",
  },
  {
    id: "cities",
    name: "GeoNames",
    url: "https://www.geonames.org/",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  },
];

export function sourceName(id: string) {
  return EVENT_SOURCES.find((source) => source.id === id)?.name ?? id;
}
