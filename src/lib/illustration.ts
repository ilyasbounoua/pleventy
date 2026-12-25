const PATHS = {
  music:
    "M150 25a50 50 0 1 0 .1 0M150 60a15 15 0 1 0 .1 0M225 30v70a14 14 0 1 1-10-13V20l45-10v65a14 14 0 1 1-10-13V25z",
  stage:
    "M0 0h300v22H0zM0 22h85C80 75 50 100 0 118zM300 22h-85c5 53 35 78 85 96zM110 118a40 40 0 0 1 80 0z",
  art: "M85 15h130v100H85zM95 25v80h110V25zM100 100l32-42 22 26 14-15 32 31zM178 38a8 8 0 1 0 .1 0",
  sport:
    "M150 17a48 48 0 1 0 .1 0M147 17h6v96h-6zM102 62h45v6h-45zM153 62h45v6h-45z",
  walk: "M150 12a34 34 0 0 1 34 34c0 26-34 62-34 62s-34-36-34-62a34 34 0 0 1 34-34zM150 33a13 13 0 1 0 .1 0M50 108h72v7H50zM178 108h72v7h-72z",
  book: "M145 32C122 19 98 19 75 25v78c23-6 47-6 70 7zM155 32c23-13 47-13 70-7v78c-23-6-47-6-70 7z",
  workshop:
    "M92 98l9-29 66-53 20 24-66 53zM175 10l12-9 20 24-12 9zM50 108h200v7H50z",
  party:
    "M147 0h6v42h-6zM147 88h6v42h-6zM78 62h46v6H78zM176 62h46v6h-46zM98 14l33 33-4 4-33-33zM202 14l-33 33 4 4 33-33zM98 116l33-33-4-4-33 33zM202 116l-33-33 4-4 33 33zM40 25a7 7 0 1 0 .1 0M262 85a9 9 0 1 0 .1 0M250 25a5 5 0 1 0 .1 0M52 95a6 6 0 1 0 .1 0",
};

const KINDS: [keyof typeof PATHS, string[]][] = [
  ["music", ["Concert", "Spectacle musical"]],
  ["stage", ["Théâtre", "Humour", "Cirque", "Danse"]],
  [
    "art",
    ["Expo", "Peinture", "Photo", "Art contemporain", "Street-art", "BD"],
  ],
  ["sport", ["Sport", "Santé"]],
  ["walk", ["Balade urbaine", "Nature"]],
  ["workshop", ["Atelier"]],
  ["book", ["Littérature", "Conférence", "Histoire", "Sciences"]],
];

export function illustration(tags: string[]) {
  const kind = KINDS.find(([, names]) =>
    names.some((name) => tags.includes(name)),
  );
  return PATHS[kind?.[0] ?? "party"];
}
