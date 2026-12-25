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
];

export const MAP_SOURCES: SourceInfo[] = [
  {
    id: "openstreetmap",
    name: "OpenStreetMap",
    url: "https://www.openstreetmap.org/copyright",
    license: "ODbL",
    licenseUrl: "https://opendatacommons.org/licenses/odbl/",
  },
];

export function sourceName(id: string) {
  return EVENT_SOURCES.find((source) => source.id === id)?.name ?? id;
}
