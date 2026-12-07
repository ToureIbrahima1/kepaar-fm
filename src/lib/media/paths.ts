/**
 * Adresses des fichiers téléversés (module pur, sans dépendance : testé tel quel).
 *
 * - `/media/<clé>` : adresse PUBLIQUE. Ne sert un fichier que s'il apparaît dans un
 *   contenu publié et visible sur le site ; sinon 404, même pour une personne connectée.
 * - `/admin/media/<clé>` : adresse PROTÉGÉE de l'administration et des aperçus. Exige une
 *   session valide et le droit de lecture sur un contenu qui utilise le fichier.
 *
 * Les contenus enregistrent toujours la forme publique (`/media/…`) ; l'administration
 * l'affiche sous la forme protégée avec `toAdminMediaSrc` / `withAdminMedia`.
 */

export const MEDIA_PREFIX = "/media/";
export const ADMIN_MEDIA_PREFIX = "/admin/media/";

/** Clé R2 acceptée : `images/<uuid>.<ext>` ou `audio/<uuid>.<ext>`. */
export const MEDIA_KEY = /^(images|audio)\/[0-9a-f-]{36}\.(jpg|png|webp|mp3|m4a|aac|ogg|wav|flac)$/;

export const isMediaKey = (key: string) => MEDIA_KEY.test(key);

/** `/media/<clé>` → `/admin/media/<clé>` ; tout autre texte est rendu tel quel. */
export function toAdminMediaSrc(src: string): string {
  return src.startsWith(MEDIA_PREFIX) && isMediaKey(src.slice(MEDIA_PREFIX.length)) ? ADMIN_MEDIA_PREFIX + src.slice(MEDIA_PREFIX.length) : src;
}

/** Copie d'un contenu où chaque adresse `/media/…` est remplacée par sa forme protégée. */
export function withAdminMedia<T>(value: T): T {
  if (typeof value === "string") return toAdminMediaSrc(value) as T;
  if (Array.isArray(value)) return value.map(withAdminMedia) as T;
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withAdminMedia(v)])) as T;
  }
  return value;
}
