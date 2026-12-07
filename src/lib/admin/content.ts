import { ensureSeeded } from "@/lib/data/seed";
import type { EmissionData, IntervenantData, RecordingData } from "@/lib/data/entities";
import {
  createEntry,
  deleteEntry,
  discardEntryDraft,
  discardSettingDraft,
  getEntry,
  getSetting,
  listEntries,
  listSlugs,
  publishEntry,
  publishSetting,
  rewriteEntryVersions,
  saveEntryDraft,
  saveSettingDraft,
  unpublishEntry,
  type EntryRecord,
  type EntryType,
  type SettingKey,
  type Versioned,
} from "@/lib/data/store";
import { uniqueSlug } from "@/lib/domain/slug";
import { participantDisplayName } from "@/lib/domain/types";
import { deleteUnusedMedia, mediaKeysIn } from "@/lib/media/store";
import type { AdminUser } from "./users";

/**
 * Opérations de l'administration sur les contenus. Les droits sont vérifiés AVANT
 * l'appel, dans les actions serveur (`src/app/admin/actions.ts`).
 */

export type EntryState = "brouillon" | "publie" | "modifie";
export const STATE_LABELS: Record<EntryState, string> = {
  brouillon: "Brouillon (non publié)",
  publie: "Publié",
  modifie: "Publié — modifications en attente",
};

export type AdminEntry<T> = EntryRecord<T> & { working: T; state: EntryState };

export function entryState(record: { published: unknown; draft: unknown }): EntryState {
  if (record.published == null) return "brouillon";
  return record.draft == null ? "publie" : "modifie";
}

function toAdmin<T>(record: EntryRecord<T>): AdminEntry<T> | null {
  const working = record.draft ?? record.published;
  return working ? { ...record, working, state: entryState(record) } : null;
}

export async function adminList<T>(type: EntryType): Promise<AdminEntry<T>[]> {
  await ensureSeeded();
  return (await listEntries<T>(type)).flatMap((r) => toAdmin(r) ?? []);
}

export async function adminGet<T>(type: EntryType, id: string): Promise<AdminEntry<T> | null> {
  await ensureSeeded();
  const record = await getEntry<T>(type, id);
  return record ? toAdmin(record) : null;
}

export const ENTRY_LABELS: Record<EntryType, string> = {
  emission: "émission",
  intervenant: "intervenant",
  enregistrement: "enregistrement",
};

export function entryTitle(type: EntryType, data: unknown): string {
  if (type === "intervenant") return participantDisplayName(data as IntervenantData);
  return (data as EmissionData | RecordingData).title;
}

/**
 * Crée ou modifie un contenu. `publish` : la version saisie devient publique ;
 * sinon elle est enregistrée en brouillon, sans changer ce que voit le public.
 */
export async function saveEntry<T>(input: {
  type: EntryType;
  id: string | null;
  data: T;
  publish: boolean;
  user: AdminUser;
}): Promise<{ id: string; slug: string; created: boolean }> {
  await ensureSeeded();
  const { type, data, publish, user } = input;
  if (!input.id) {
    const id = crypto.randomUUID();
    const slug = uniqueSlug(entryTitle(type, data), await listSlugs(type));
    await createEntry(type, id, slug, data, user.id);
    if (publish) await publishEntry(type, id, data, user.id);
    return { id, slug, created: true };
  }
  const record = await getEntry<T>(type, input.id);
  if (!record) throw new NotFoundError();
  if (publish) await publishEntry(type, record.id, data, user.id);
  else await saveEntryDraft(type, record.id, data, user.id);
  await deleteUnusedMedia(mediaKeysIn(record.published, record.draft));
  return { id: record.id, slug: record.slug, created: false };
}

export class NotFoundError extends Error {
  constructor() {
    super("Ce contenu n’existe plus (il a peut-être été supprimé).");
  }
}

export class BlockedError extends Error {}

export type EntryCommand = "publier" | "depublier" | "abandonner" | "supprimer";

/** Publier la version de travail, dépublier, abandonner le brouillon, supprimer. */
export async function runEntryCommand(type: EntryType, id: string, command: EntryCommand, user: AdminUser) {
  await ensureSeeded();
  const record = await getEntry<unknown>(type, id);
  if (!record) throw new NotFoundError();
  const title = entryTitle(type, record.draft ?? record.published);
  switch (command) {
    case "publier": {
      const data = record.draft ?? record.published;
      await publishEntry(type, id, data, user.id);
      await deleteUnusedMedia(mediaKeysIn(record.published));
      break;
    }
    case "depublier":
      if (record.published == null) throw new BlockedError("Ce contenu n’est pas publié.");
      await unpublishEntry(type, id, user.id);
      break;
    case "abandonner":
      if (record.published == null) throw new BlockedError("Ce contenu n’a jamais été publié : supprimez-le si vous n’en voulez plus.");
      await discardEntryDraft(type, id, user.id);
      await deleteUnusedMedia(mediaKeysIn(record.draft));
      break;
    case "supprimer":
      await deleteWithLinks(type, record);
      await deleteUnusedMedia(mediaKeysIn(record.published, record.draft));
      break;
  }
  return { title, wasPublished: record.published != null };
}

/** Suppression en gardant les autres contenus cohérents. */
async function deleteWithLinks(type: EntryType, record: EntryRecord<unknown>) {
  if (type === "emission") {
    const recordings = await listEntries<RecordingData>("enregistrement");
    const linked = recordings.filter((r) => r.published?.emissionId === record.id || r.draft?.emissionId === record.id);
    if (linked.length > 0)
      throw new BlockedError(
        `Impossible de supprimer cette émission : ${linked.length} enregistrement${linked.length > 1 ? "s y sont rattachés" : " y est rattaché"}. Supprimez-les ou rattachez-les à une autre émission d’abord.`,
      );
  }
  if (type === "intervenant") {
    // Retire la personne des émissions et des enregistrements (versions publiée et brouillon).
    for (const e of await listEntries<EmissionData>("emission")) {
      const strip = (d: EmissionData | null) => (d ? { ...d, participants: d.participants.filter((l) => l.participantId !== record.id) } : null);
      const touched = [e.published, e.draft].some((d) => d?.participants.some((l) => l.participantId === record.id));
      if (touched) await rewriteEntryVersions("emission", e.id, strip(e.published), strip(e.draft));
    }
    for (const r of await listEntries<RecordingData>("enregistrement")) {
      const strip = (d: RecordingData | null) => (d ? { ...d, participantIds: d.participantIds.filter((p) => p !== record.id) } : null);
      const touched = [r.published, r.draft].some((d) => d?.participantIds.includes(record.id));
      if (touched) await rewriteEntryVersions("enregistrement", r.id, strip(r.published), strip(r.draft));
    }
  }
  await deleteEntry(type, record.id);
}

/**
 * Associations depuis la fiche d'un intervenant : remplace ses rôles dans chaque émission
 * (version de travail), en brouillon ou publiés directement selon `publish`.
 */
export async function saveAppearances(participantId: string, links: { emissionId: string; role: string }[], publish: boolean, user: AdminUser) {
  const emissions = await listEntries<EmissionData>("emission");
  const changed: string[] = [];
  for (const e of emissions) {
    const working = e.draft ?? e.published;
    if (!working) continue;
    const kept = working.participants.filter((l) => l.participantId !== participantId);
    const mine = working.participants.filter((l) => l.participantId === participantId);
    const wanted = links.filter((l) => l.emissionId === e.id).map((l) => ({ participantId, role: l.role }));
    const same = mine.length === wanted.length && mine.every((l, i) => l.role === wanted[i].role);
    if (same) continue;
    const next = { ...working, participants: [...kept, ...wanted] };
    if (publish) await publishEntry("emission", e.id, next, user.id);
    else await saveEntryDraft("emission", e.id, next, user.id);
    changed.push(working.title);
  }
  return changed;
}

/* ------------------------------ Contenus uniques ------------------------------ */

export async function adminSetting<T>(key: SettingKey, fallback: T): Promise<{ working: T; record: Versioned<T> | null; state: EntryState }> {
  await ensureSeeded();
  const record = await getSetting<T>(key);
  return {
    working: record?.draft ?? record?.published ?? fallback,
    record,
    state: record ? entryState(record) : "brouillon",
  };
}

export async function saveSetting<T>(key: SettingKey, data: T, publish: boolean, user: AdminUser) {
  await ensureSeeded();
  if (publish) await publishSetting(key, data, user.id);
  else await saveSettingDraft(key, data, user.id);
}

export async function discardSetting(key: SettingKey, user: AdminUser) {
  await discardSettingDraft(key, user.id);
}
