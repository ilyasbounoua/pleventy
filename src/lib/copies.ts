export type Pair = {
  a: string;
  b: string;
  aRank: number;
  bRank: number;
  aDays: number;
  bDays: number;
  sharedDays: number;
  sameStarts: number;
  sameTitle: boolean;
};

type Link = { copy: string; original: string; rank: number; shared: number };

function link(pair: Pair): Link | null {
  const { a, b, aRank, bRank, aDays, bDays, sharedDays, sameTitle } = pair;
  const sameShow = sameTitle ? sharedDays : pair.sameStarts;
  const aCovered = sharedDays * 2 >= aDays;
  const bCovered = sharedDays * 2 >= bDays;
  const aIsCopy = { copy: a, original: b, rank: bRank, shared: sharedDays };
  const bIsCopy = { copy: b, original: a, rank: aRank, shared: sharedDays };

  if (aCovered && bCovered) return aRank <= bRank ? bIsCopy : aIsCopy;
  if (aCovered && sameShow * 2 >= aDays) return aIsCopy;
  if (bCovered && sameShow * 2 >= bDays) return bIsCopy;
  return null;
}

export function findCopies(pairs: Pair[]): Map<string, string> {
  const originals = new Map<string, string>();
  const links = pairs
    .map(link)
    .filter((found) => found !== null)
    .sort((x, y) => x.rank - y.rank || y.shared - x.shared);

  const root = (id: string): string => {
    const original = originals.get(id);
    return original === undefined ? id : root(original);
  };
  for (const { copy, original } of links) {
    if (!originals.has(copy) && root(original) !== copy) {
      originals.set(copy, original);
    }
  }
  return new Map([...originals.keys()].map((id) => [id, root(id)]));
}
