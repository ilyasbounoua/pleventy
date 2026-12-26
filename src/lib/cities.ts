export const MAIN_CITIES = [
  "Paris",
  "Marseille",
  "Lyon",
  "Toulouse",
  "Nantes",
  "Bordeaux",
  "Lille",
  "Rennes",
  "Strasbourg",
  "Montpellier",
  "Rouen",
  "Grenoble",
  "Clermont-Ferrand",
  "Brest",
  "Caen",
  "Tours",
  "Dijon",
];

export function inCity(city: string) {
  if (city.startsWith("Le ")) return `au ${city.slice(3)}`;
  if (city.startsWith("Les ")) return `aux ${city.slice(4)}`;
  return `à ${city}`;
}
