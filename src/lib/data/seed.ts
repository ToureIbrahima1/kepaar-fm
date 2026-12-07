import { db } from "@/lib/cloudflare";
import { emissions, participants } from "@/content/programmes";
import { initialContact } from "@/content/contact";
import { initialSupport } from "@/content/soutien";
import { initialTexts } from "@/content/textes";
import { toStored } from "./entities";

/**
 * Contenu initial : au tout premier démarrage (base vide), insère les contenus fournis
 * par la radio (`src/content/`) comme versions publiées. Ne s'exécute qu'UNE fois :
 * le marqueur `meta.contenu_initial` empêche toute réinsertion, même si l'équipe
 * supprime ensuite ces contenus dans l'administration.
 */
const MARKER = "contenu_initial";
let done = false;

export async function ensureSeeded(): Promise<void> {
  if (done) return;
  const d1 = await db();
  const marker = await d1.prepare("SELECT value FROM meta WHERE key = ?").bind(MARKER).first<{ value: string }>();
  if (marker) {
    done = true;
    return;
  }
  const at = new Date().toISOString();
  const by = "contenu-initial";
  const entry = d1.prepare(
    `INSERT OR IGNORE INTO entries (type, id, slug, published, draft, created_at, created_by, updated_at, updated_by, published_at, published_by)
     VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)`,
  );
  const setting = d1.prepare(
    `INSERT OR IGNORE INTO settings (key, published, draft, updated_at, updated_by, published_at, published_by)
     VALUES (?, ?, NULL, ?, ?, ?, ?)`,
  );
  // Un seul lot = une seule transaction : tout ou rien.
  await d1.batch([
    ...participants
      .filter((p) => p.status === "published")
      .map((p) => entry.bind("intervenant", p.id, p.slug, JSON.stringify(toStored(p)), p.createdAt, by, p.updatedAt, by, at, by)),
    ...emissions
      .filter((e) => e.status === "published")
      .map((e) => entry.bind("emission", e.id, e.slug, JSON.stringify(toStored(e)), e.createdAt, by, e.updatedAt, by, at, by)),
    setting.bind("textes", JSON.stringify(initialTexts), at, by, at, by),
    setting.bind("contact", JSON.stringify(initialContact), at, by, at, by),
    setting.bind("soutien", JSON.stringify(initialSupport), at, by, at, by),
    d1.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)").bind(MARKER, at),
  ]);
  done = true;
}
