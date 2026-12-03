/**
 * Adresses (slugs) des émissions et des participants.
 *
 * Règles :
 * - un slug est généré UNE FOIS, à la création, à partir du nom ou du titre ;
 * - il ne change pas quand le nom est modifié (les liens partagés restent valides) ;
 * - il est unique : deux personnes du même nom reçoivent « nom » et « nom-2 ».
 * Les relations entre données utilisent toujours l'identifiant (`id`), jamais le nom.
 */

/** « Cheikh Ibrâhîm Niasse » → « cheikh-ibrahim-niasse ». */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // accents
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Slug libre le plus proche : « nom », sinon « nom-2 », « nom-3 »… */
export function uniqueSlug(text: string, takenSlugs: Iterable<string>): string {
  const taken = new Set(takenSlugs);
  const base = slugify(text) || "sans-titre";
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/** Forme acceptée pour un slug (utilisée aussi pour filtrer les adresses inconnues). */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
