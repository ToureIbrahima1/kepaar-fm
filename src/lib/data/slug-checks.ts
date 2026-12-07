import { SLUG_PATTERN } from "@/lib/domain/slug";
import { ensureSeeded } from "./seed";
import { isPublishedSlug } from "./store";

/**
 * Vérifications utilisées par `src/proxy.ts` avant le rendu, pour répondre un vrai
 * code 404. Requête ciblée sur l'adresse, sans cache : toujours à jour après une
 * publication (conclusion de l'essai Cloudflare : « use cache » est ignoré dans le proxy).
 */
async function exists(type: "emission" | "intervenant", slug: string) {
  if (!SLUG_PATTERN.test(slug)) return false;
  await ensureSeeded();
  return isPublishedSlug(type, slug);
}

export const isPublishedEmissionSlug = (slug: string) => exists("emission", slug);
export const isPublishedParticipantSlug = (slug: string) => exists("intervenant", slug);
