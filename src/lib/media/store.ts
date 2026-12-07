import { db, mediaBucket } from "@/lib/cloudflare";
import { MEDIA_PREFIX } from "./paths";

/**
 * Fichiers téléversés (affiches, photos, audio), stockés dans R2 sous une clé
 * imprévisible (`images/<uuid>.jpg`, `audio/<uuid>.mp3`) et servis par /media/<clé>.
 * Les fichiers d'origine livrés avec le site (/images/…) ne sont jamais touchés.
 */

const KEY_IN_TEXT = /\/media\/((?:images|audio)\/[0-9a-f-]{36}\.[a-z0-9]{2,4})/g;

export const srcToKey = (src: string) => (src.startsWith(MEDIA_PREFIX) ? src.slice(MEDIA_PREFIX.length) : null);
export const keyToSrc = (key: string) => `${MEDIA_PREFIX}${key}`;

/** Clés de fichiers mentionnées dans des contenus (versions publiée et brouillon). */
export function mediaKeysIn(...values: unknown[]): string[] {
  const keys = new Set<string>();
  for (const value of values) {
    if (value == null) continue;
    for (const match of JSON.stringify(value).matchAll(KEY_IN_TEXT)) keys.add(match[1]);
  }
  return [...keys];
}

export async function registerMedia(input: {
  key: string;
  kind: "audio" | "image";
  filename: string;
  contentType: string;
  size: number;
  width?: number;
  height?: number;
  userId: string;
}) {
  await (await db())
    .prepare(
      `INSERT INTO media (key, kind, filename, content_type, size, width, height, uploaded_by, uploaded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET size = excluded.size`,
    )
    .bind(input.key, input.kind, input.filename.slice(0, 200), input.contentType, input.size, input.width ?? null, input.height ?? null, input.userId, new Date().toISOString())
    .run();
}

async function isReferenced(key: string): Promise<boolean> {
  // instr() plutôt que LIKE : D1 limite les motifs LIKE à 50 caractères.
  const needle = `/media/${key}`;
  const database = await db();
  const entry = await database.prepare("SELECT 1 AS x FROM entries WHERE instr(published, ?) > 0 OR instr(draft, ?) > 0 LIMIT 1").bind(needle, needle).first();
  if (entry) return true;
  const setting = await database.prepare("SELECT 1 AS x FROM settings WHERE instr(published, ?) > 0 OR instr(draft, ?) > 0 LIMIT 1").bind(needle, needle).first();
  return setting !== null;
}

/** Supprime les fichiers donnés s'ils ne sont plus utilisés par aucun contenu. Renvoie le nombre supprimé. */
export async function deleteUnusedMedia(keys: string[]): Promise<number> {
  let removed = 0;
  for (const key of keys) {
    if (await isReferenced(key)) continue;
    await (await mediaBucket()).delete(key);
    await (await db()).prepare("DELETE FROM media WHERE key = ?").bind(key).run();
    removed += 1;
  }
  return removed;
}

/** Fichiers téléversés depuis plus de `olderThanMs` et utilisés nulle part (envois abandonnés). */
export async function findOrphanMedia(olderThanMs = 24 * 3600_000): Promise<{ key: string; filename: string; size: number }[]> {
  const before = new Date(Date.now() - olderThanMs).toISOString();
  const { results } = await (await db())
    .prepare("SELECT key, filename, size FROM media WHERE uploaded_at < ?")
    .bind(before)
    .all<{ key: string; filename: string; size: number }>();
  const orphans = [];
  for (const row of results) if (!(await isReferenced(row.key))) orphans.push(row);
  return orphans;
}

export async function mediaUsage(): Promise<{ count: number; bytes: number }> {
  const row = await (await db()).prepare("SELECT COUNT(*) AS count, COALESCE(SUM(size), 0) AS bytes FROM media").first<{ count: number; bytes: number }>();
  return row ?? { count: 0, bytes: 0 };
}
