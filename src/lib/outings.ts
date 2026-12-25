import { simplify } from "./places.ts";

const NOT_OUTINGS =
  /^permanences?\b|\becrivains? publi(c|que)s?\b|\baide (numerique|informatique)|^sos (smartphone|cyber|informatique)|\bdroits? (en sante|des etrangers)\b|^cite (de la sante|des metiers)$|^preserver sa sante\b|^que choisir\b|\bpoints paris emploi\b|\bforum (des )?metiers\b|^recrutement\b|\bbudget participatif\b|\b(broyage|broyat|dechets verts)\b|\binscriptions 20\d\d|\bouverture des inscriptions\b|\bfermeture du \d|\bclub egalite professionnelle\b|\bfuturs (parents|peres)\b/;

export function isOuting(title: string) {
  return !NOT_OUTINGS.test(simplify(title));
}
