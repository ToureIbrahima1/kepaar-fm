import { unstable_cache } from "next/cache";
import type { Emission, Participant, Recording } from "@/lib/domain/types";
import type { ContactSettings } from "@/lib/domain/contact";
import type { SupportSettings } from "@/lib/domain/donations";
import type { SiteTexts } from "@/lib/domain/site-texts";
import { initialContact } from "@/content/contact";
import { initialSupport } from "@/content/soutien";
import { initialTexts } from "@/content/textes";
import { withAdminMedia } from "@/lib/media/paths";
import { hydrate, type EmissionData, type IntervenantData, type RecordingData } from "./entities";
import { ensureSeeded } from "./seed";
import { getSetting, listEntries, listPublishedEntries, type EntryType, type SettingKey } from "./store";

/**
 * Source de données brute du site. Les pages ne la lisent jamais directement :
 * elles passent par `queries.ts`.
 *
 * - `publishedSource` : versions PUBLIÉES uniquement, mises en cache et invalidées
 *   par l'administration à chaque publication (étiquette `CONTENT_TAG`).
 * - `previewSource()` : versions de travail (brouillon s'il existe, sinon publiée),
 *   jamais mises en cache, réservée aux aperçus de l'administration.
 */
export interface ContentSource {
  listEmissions(): Promise<Emission[]>;
  listParticipants(): Promise<Participant[]>;
  listRecordings(): Promise<Recording[]>;
  getTexts(): Promise<SiteTexts>;
  getContact(): Promise<ContactSettings>;
  getSupport(): Promise<SupportSettings>;
}

/** Étiquette de cache de tout le contenu public (invalidée à chaque publication). */
export const CONTENT_TAG = "contenu";

async function published<T>(type: EntryType) {
  await ensureSeeded();
  const rows = await listPublishedEntries<T>(type);
  return rows.map((r) => hydrate(r, r.published as T, "published"));
}

async function publishedSetting<T>(key: SettingKey, fallback: T): Promise<T> {
  await ensureSeeded();
  return (await getSetting<T>(key))?.published ?? fallback;
}

const cached = <T>(name: string, fn: () => Promise<T>) => unstable_cache(fn, [name], { tags: [CONTENT_TAG] });

export const publishedSource: ContentSource = {
  listEmissions: cached("emissions", () => published<EmissionData>("emission")),
  listParticipants: cached("intervenants", () => published<IntervenantData>("intervenant")),
  listRecordings: cached("enregistrements", () => published<RecordingData>("enregistrement")),
  getTexts: cached("textes", () => publishedSetting("textes", initialTexts)),
  getContact: cached("contact", () => publishedSetting("contact", initialContact)),
  getSupport: cached("soutien", () => publishedSetting("soutien", initialSupport)),
};

/** Domaines de contenu (mêmes noms que les permissions de l'administration). */
export type PreviewArea = "emission" | "intervenant" | "enregistrement" | "textes" | "contact" | "soutien";

/**
 * Aperçu : chaque contenu sous sa version de travail. Tout est renvoyé comme
 * « publié » pour que les requêtes publiques l'affichent tel qu'il le sera.
 *
 * `canRead(domaine)` limite les brouillons visibles aux droits de la personne : pour un
 * domaine qu'elle ne peut pas lire, l'aperçu montre seulement la version publique.
 * Les adresses de fichiers passent par `/admin/media/…` (protégée) au lieu de `/media/…`
 * (qui ne sert que les fichiers publiés).
 */
export function previewSource(canRead: (area: PreviewArea) => boolean): ContentSource {
  async function working<T, R>(type: EntryType, area: PreviewArea, publicList: () => Promise<R[]>): Promise<R[]> {
    if (!canRead(area)) return withAdminMedia(await publicList());
    await ensureSeeded();
    const rows = await listEntries<T>(type);
    return withAdminMedia(
      rows.flatMap((r) => {
        const data = r.draft ?? r.published;
        return data ? [hydrate(r, data, "published") as R] : [];
      }),
    );
  }
  async function workingSetting<T>(key: SettingKey, fallback: T): Promise<T> {
    if (!canRead(key)) return withAdminMedia(await publishedSetting(key, fallback));
    await ensureSeeded();
    const s = await getSetting<T>(key);
    return withAdminMedia(s?.draft ?? s?.published ?? fallback);
  }
  return {
    listEmissions: () => working<EmissionData, Emission>("emission", "emission", publishedSource.listEmissions),
    listParticipants: () => working<IntervenantData, Participant>("intervenant", "intervenant", publishedSource.listParticipants),
    listRecordings: () => working<RecordingData, Recording>("enregistrement", "enregistrement", publishedSource.listRecordings),
    getTexts: () => workingSetting("textes", initialTexts),
    getContact: () => workingSetting("contact", initialContact),
    getSupport: () => workingSetting("soutien", initialSupport),
  };
}
