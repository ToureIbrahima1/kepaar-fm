import { db } from "@/lib/cloudflare";

/**
 * Accès bas niveau à la base D1 pour les contenus.
 *
 * Chaque contenu garde deux versions JSON : `published` (ce que voit le public) et
 * `draft` (les modifications en préparation). Le site public ne lit QUE `published` ;
 * l'administration et les aperçus lisent `draft` s'il existe, sinon `published`.
 */

export type EntryType = "emission" | "intervenant" | "enregistrement";
export type SettingKey = "textes" | "contact" | "soutien";

export type Versioned<T> = {
  published: T | null;
  draft: T | null;
  updatedAt: string;
  updatedBy: string | null;
  publishedAt: string | null;
  publishedBy: string | null;
};

export type EntryRecord<T> = Versioned<T> & {
  type: EntryType;
  id: string;
  slug: string;
  createdAt: string;
};

type EntryRow = {
  type: EntryType;
  id: string;
  slug: string;
  published: string | null;
  draft: string | null;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
  published_at: string | null;
  published_by: string | null;
};

type SettingRow = Omit<EntryRow, "type" | "id" | "slug" | "created_at"> & { key: SettingKey };

const parse = <T>(json: string | null): T | null => (json ? (JSON.parse(json) as T) : null);
const now = () => new Date().toISOString();

function toEntry<T>(row: EntryRow): EntryRecord<T> {
  return {
    type: row.type,
    id: row.id,
    slug: row.slug,
    published: parse<T>(row.published),
    draft: parse<T>(row.draft),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    publishedAt: row.published_at,
    publishedBy: row.published_by,
  };
}

/** Tous les contenus d'un type, quel que soit leur état (administration). */
export async function listEntries<T>(type: EntryType): Promise<EntryRecord<T>[]> {
  const { results } = await (await db())
    .prepare("SELECT * FROM entries WHERE type = ? ORDER BY updated_at DESC")
    .bind(type)
    .all<EntryRow>();
  return results.map((r) => toEntry<T>(r));
}

/** Contenus publiés d'un type (site public). */
export async function listPublishedEntries<T>(type: EntryType): Promise<EntryRecord<T>[]> {
  const { results } = await (await db())
    .prepare("SELECT * FROM entries WHERE type = ? AND published IS NOT NULL")
    .bind(type)
    .all<EntryRow>();
  return results.map((r) => toEntry<T>(r));
}

export async function getEntry<T>(type: EntryType, id: string): Promise<EntryRecord<T> | null> {
  const row = await (await db())
    .prepare("SELECT * FROM entries WHERE type = ? AND id = ?")
    .bind(type, id)
    .first<EntryRow>();
  return row ? toEntry<T>(row) : null;
}

export async function listSlugs(type: EntryType): Promise<string[]> {
  const { results } = await (await db())
    .prepare("SELECT slug FROM entries WHERE type = ?")
    .bind(type)
    .all<{ slug: string }>();
  return results.map((r) => r.slug);
}

/** Vérification ciblée (proxy) : une adresse publiée existe-t-elle ? */
export async function isPublishedSlug(type: EntryType, slug: string): Promise<boolean> {
  const row = await (await db())
    .prepare("SELECT 1 AS ok FROM entries WHERE type = ? AND slug = ? AND published IS NOT NULL LIMIT 1")
    .bind(type, slug)
    .first<{ ok: number }>();
  return row !== null;
}

/** Nouveau contenu, créé à l'état de brouillon. */
export async function createEntry<T>(type: EntryType, id: string, slug: string, draft: T, userId: string) {
  const at = now();
  await (await db())
    .prepare(
      "INSERT INTO entries (type, id, slug, published, draft, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?)",
    )
    .bind(type, id, slug, JSON.stringify(draft), at, userId, at, userId)
    .run();
}

/** Enregistre le brouillon sans toucher à la version publiée. */
export async function saveEntryDraft<T>(type: EntryType, id: string, draft: T, userId: string) {
  await (await db())
    .prepare("UPDATE entries SET draft = ?, updated_at = ?, updated_by = ? WHERE type = ? AND id = ?")
    .bind(JSON.stringify(draft), now(), userId, type, id)
    .run();
}

/** Publie : la version fournie devient la version publique, le brouillon est vidé. */
export async function publishEntry<T>(type: EntryType, id: string, data: T, userId: string) {
  const at = now();
  await (await db())
    .prepare(
      "UPDATE entries SET published = ?, draft = NULL, updated_at = ?, updated_by = ?, published_at = ?, published_by = ? WHERE type = ? AND id = ?",
    )
    .bind(JSON.stringify(data), at, userId, at, userId, type, id)
    .run();
}

/** Dépublie : retire le contenu du site, en le conservant comme brouillon. */
export async function unpublishEntry(type: EntryType, id: string, userId: string) {
  await (await db())
    .prepare(
      "UPDATE entries SET draft = COALESCE(draft, published), published = NULL, updated_at = ?, updated_by = ? WHERE type = ? AND id = ?",
    )
    .bind(now(), userId, type, id)
    .run();
}

/** Abandonne les modifications en attente (seulement si une version publiée existe). */
export async function discardEntryDraft(type: EntryType, id: string, userId: string) {
  await (await db())
    .prepare(
      "UPDATE entries SET draft = NULL, updated_at = ?, updated_by = ? WHERE type = ? AND id = ? AND published IS NOT NULL",
    )
    .bind(now(), userId, type, id)
    .run();
}

export async function deleteEntry(type: EntryType, id: string) {
  await (await db()).prepare("DELETE FROM entries WHERE type = ? AND id = ?").bind(type, id).run();
}

/** Met à jour les deux versions d'un contenu en une fois (nettoyage de liens après suppression). */
export async function rewriteEntryVersions<T>(type: EntryType, id: string, published: T | null, draft: T | null) {
  await (await db())
    .prepare("UPDATE entries SET published = ?, draft = ? WHERE type = ? AND id = ?")
    .bind(published ? JSON.stringify(published) : null, draft ? JSON.stringify(draft) : null, type, id)
    .run();
}

/* ------------------------------ Contenus uniques ------------------------------ */

function toSetting<T>(row: SettingRow): Versioned<T> {
  return {
    published: parse<T>(row.published),
    draft: parse<T>(row.draft),
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    publishedAt: row.published_at,
    publishedBy: row.published_by,
  };
}

export async function getSetting<T>(key: SettingKey): Promise<Versioned<T> | null> {
  const row = await (await db()).prepare("SELECT * FROM settings WHERE key = ?").bind(key).first<SettingRow>();
  return row ? toSetting<T>(row) : null;
}

export async function listSettings(): Promise<(Versioned<unknown> & { key: SettingKey })[]> {
  const { results } = await (await db()).prepare("SELECT * FROM settings").all<SettingRow>();
  return results.map((r) => ({ key: r.key, ...toSetting<unknown>(r) }));
}

export async function saveSettingDraft<T>(key: SettingKey, draft: T, userId: string) {
  await (await db())
    .prepare(
      `INSERT INTO settings (key, published, draft, updated_at, updated_by) VALUES (?, NULL, ?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET draft = excluded.draft, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    )
    .bind(key, JSON.stringify(draft), now(), userId)
    .run();
}

export async function publishSetting<T>(key: SettingKey, data: T, userId: string) {
  const at = now();
  await (await db())
    .prepare(
      `INSERT INTO settings (key, published, draft, updated_at, updated_by, published_at, published_by) VALUES (?, ?, NULL, ?, ?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET published = excluded.published, draft = NULL, updated_at = excluded.updated_at,
         updated_by = excluded.updated_by, published_at = excluded.published_at, published_by = excluded.published_by`,
    )
    .bind(key, JSON.stringify(data), at, userId, at, userId)
    .run();
}

export async function discardSettingDraft(key: SettingKey, userId: string) {
  await (await db())
    .prepare("UPDATE settings SET draft = NULL, updated_at = ?, updated_by = ? WHERE key = ? AND published IS NOT NULL")
    .bind(now(), userId, key)
    .run();
}
