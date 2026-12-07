/**
 * Export logique complet de la base D1 (format « kfm-base-v1 », JSON) :
 * schéma exact (instructions CREATE de sqlite_master) + toutes les lignes, table par table.
 *
 * Utilise seulement la liaison D1 du Worker : aucun jeton d'API Cloudflare n'est nécessaire.
 * Les tables techniques éphémères (sessions, liens à usage unique, compteurs de connexion)
 * sont exportées sans leurs lignes : les restaurer rouvrirait des sessions ou des liens.
 *
 * La restauration (scripts/sauvegarde.mjs) recrée une base SQLite et un fichier SQL
 * applicable à une NOUVELLE base D1, puis compare les nombres de lignes et les empreintes.
 */

/** Sous-ensemble de l'API D1 utilisé ici (permet les tests avec node:sqlite). */
export type BaseLecture = {
  prepare(sql: string): { bind(...values: unknown[]): { all<T = Record<string, unknown>>(): Promise<{ results: T[] }> } };
};

export const FORMAT_BASE = "kfm-base-v1";
export const TABLES_SANS_LIGNES = new Set(["sessions", "account_tokens", "login_throttle"]);
const PAGE = 500;

export type ExportBase = {
  format: typeof FORMAT_BASE;
  creeLe: string;
  schema: { type: string; name: string; tbl_name: string; sql: string }[];
  tables: Record<string, { colonnes: string[]; lignes: unknown[][]; empreinte: string }>;
};

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;

/** Valeurs binaires éventuelles → objet { $b64 } (JSON ne sait pas représenter les octets). */
function valeur(v: unknown): unknown {
  if (v instanceof ArrayBuffer || v instanceof Uint8Array) return { $b64: btoa(String.fromCharCode(...new Uint8Array(v))) };
  if (Array.isArray(v) && v.every((x) => typeof x === "number")) return { $b64: btoa(String.fromCharCode(...v)) };
  return v;
}

async function empreinte(lignes: unknown[][]): Promise<string> {
  const data = new TextEncoder().encode(JSON.stringify(lignes));
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function exporterBase(db: BaseLecture, maintenant = new Date()): Promise<ExportBase> {
  const { results: schema } = await db
    .prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 ELSE 2 END, name")
    .bind()
    .all<{ type: string; name: string; tbl_name: string; sql: string }>();

  const tables: ExportBase["tables"] = {};
  for (const t of schema.filter((s) => s.type === "table")) {
    const { results: cols } = await db.prepare(`SELECT name FROM pragma_table_info(?) ORDER BY cid`).bind(t.name).all<{ name: string }>();
    const colonnes = cols.map((c) => c.name);
    const lignes: unknown[][] = [];
    if (!TABLES_SANS_LIGNES.has(t.name)) {
      const select = `SELECT ${colonnes.map(quote).join(", ")} FROM ${quote(t.name)} ORDER BY rowid LIMIT ? OFFSET ?`;
      for (let offset = 0; ; offset += PAGE) {
        const { results } = await db.prepare(select).bind(PAGE, offset).all<Record<string, unknown>>();
        for (const row of results) lignes.push(colonnes.map((c) => valeur(row[c])));
        if (results.length < PAGE) break;
      }
    }
    tables[t.name] = { colonnes, lignes, empreinte: await empreinte(lignes) };
  }
  return { format: FORMAT_BASE, creeLe: maintenant.toISOString(), schema, tables };
}

/** Recalcule l'empreinte d'une table (contrôle après restauration). */
export const empreinteLignes = empreinte;
