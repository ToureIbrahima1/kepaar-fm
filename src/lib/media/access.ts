import { unstable_cache } from "next/cache";
import { db } from "@/lib/cloudflare";
import type { AdminUser } from "@/lib/admin/users";
import { can, type Area } from "@/lib/admin/permissions";
import { publicQueries } from "@/lib/data/queries";
import { CONTENT_TAG } from "@/lib/data/source";
import { mediaKeysIn } from "./store";

/**
 * Qui peut lire quel fichier téléversé.
 *
 * - Public : seulement les fichiers présents dans ce que le site affiche réellement
 *   (contenu publié ET visible : un enregistrement dont l'émission n'est pas publiée,
 *   ou un intervenant retiré du site, ne rend pas son fichier public).
 *   La liste est mise en cache et invalidée à chaque publication / dépublication.
 * - Administration : un fichier est lisible si la personne a le droit `lire` sur au moins
 *   un contenu qui l'utilise (version publiée ou brouillon). Un fichier qui n'est encore
 *   utilisé nulle part (envoi en cours, formulaire pas encore enregistré) n'est lisible
 *   que par la personne qui l'a envoyé et par les administrateurs.
 */

export const publishedMediaKeys = unstable_cache(
  async (): Promise<string[]> => {
    const q = publicQueries;
    const [emissions, participants, recordings, texts, contact, support] = await Promise.all([
      q.getPublishedEmissions(),
      q.getPublishedParticipants(),
      q.getPublishedRecordings(),
      q.getTexts(),
      q.getContact(),
      q.getSupport(),
    ]);
    // Seules les données propres à chaque élément comptent : pas les relations (lineup…),
    // déjà filtrées sur les éléments publiés.
    return mediaKeysIn(emissions, participants, recordings, texts, contact, support);
  },
  ["medias-publics"],
  { tags: [CONTENT_TAG] },
);

export async function isPublishedMedia(key: string): Promise<boolean> {
  return (await publishedMediaKeys()).includes(key);
}

const ENTRY_AREA: Record<string, Area> = { emission: "emission", intervenant: "intervenant", enregistrement: "enregistrement" };
const SETTING_AREA: Record<string, Area> = { textes: "textes", contact: "contact", soutien: "soutien" };

/** Domaines des contenus (publiés ou brouillons) qui utilisent ce fichier. */
async function areasUsing(key: string): Promise<Area[]> {
  const database = await db();
  // instr() plutôt que LIKE : D1 limite les motifs LIKE à 50 caractères.
  const needle = `/media/${key}`;
  const [entries, settings] = await Promise.all([
    database.prepare("SELECT DISTINCT type FROM entries WHERE instr(published, ?) > 0 OR instr(draft, ?) > 0").bind(needle, needle).all<{ type: string }>(),
    database.prepare("SELECT key FROM settings WHERE instr(published, ?) > 0 OR instr(draft, ?) > 0").bind(needle, needle).all<{ key: string }>(),
  ]);
  return [
    ...entries.results.map((r) => ENTRY_AREA[r.type]),
    ...settings.results.map((r) => SETTING_AREA[r.key]),
  ].filter((a): a is Area => Boolean(a));
}

export type MediaDecision = "autorise" | "refuse" | "inconnu";

export async function adminMediaDecision(user: AdminUser, key: string): Promise<MediaDecision> {
  const areas = await areasUsing(key);
  if (areas.length > 0) return areas.some((area) => can(user.role, area, "lire")) ? "autorise" : "refuse";
  const row = await (await db()).prepare("SELECT uploaded_by FROM media WHERE key = ?").bind(key).first<{ uploaded_by: string | null }>();
  if (!row) return "inconnu";
  return row.uploaded_by === user.id || user.role === "administrateur" ? "autorise" : "refuse";
}
