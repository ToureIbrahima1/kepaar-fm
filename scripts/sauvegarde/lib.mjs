// Outils de restauration HORS LIGNE (poste d'un responsable), sans Cloudflare.
// Utilisés par scripts/sauvegarde/cli.mjs et par les tests (tests/unit/sauvegarde-*.test.ts).
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { lireEntete } from "../../services/sauvegarde/src/chiffrement.ts";
import { empreinteLignes, FORMAT_BASE } from "../../services/sauvegarde/src/export-base.ts";

/** Paire de clés RSA-4096 ; la clé privée est chiffrée (AES-256) par la phrase secrète. */
export function genererCles(phrase, bits = 4096) {
  if (!phrase || phrase.length < 16) throw new Error("Phrase secrète trop courte (16 caractères au minimum).");
  return crypto.generateKeyPairSync("rsa", {
    modulusLength: bits,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem", cipher: "aes-256-cbc", passphrase: phrase },
  });
}

/** Déchiffre un fichier « kfm-sauvegarde-v1 » et vérifie son empreinte. Renvoie les octets clairs. */
export function dechiffrer(fichier, clePriveePem, phrase) {
  const { entete, chiffre } = lireEntete(new Uint8Array(fichier));
  const cleAes = crypto.privateDecrypt(
    { key: clePriveePem, passphrase: phrase, oaepHash: "sha256", padding: crypto.constants.RSA_PKCS1_OAEP_PADDING },
    Buffer.from(entete.enveloppe, "base64"),
  );
  const tag = chiffre.subarray(chiffre.length - 16);
  const d = crypto.createDecipheriv("aes-256-gcm", cleAes, Buffer.from(entete.iv, "base64"));
  d.setAuthTag(tag);
  const clair = Buffer.concat([d.update(chiffre.subarray(0, chiffre.length - 16)), d.final()]); // lève une erreur si altéré
  const sha = crypto.createHash("sha256").update(clair).digest("hex");
  if (sha !== entete.sha256Clair || clair.length !== entete.tailleClaire) throw new Error("Empreinte des données déchiffrées différente de l'original");
  return { clair, entete };
}

const quote = (n) => `"${String(n).replaceAll('"', '""')}"`;
const decode = (v) => (v && typeof v === "object" && "$b64" in v ? Buffer.from(v.$b64, "base64") : v);
function sqlLitteral(v) {
  v = decode(v);
  if (v === null || v === undefined) return "NULL";
  if (Buffer.isBuffer(v)) return `X'${v.toString("hex")}'`;
  if (typeof v === "number" || typeof v === "bigint") return String(v);
  return `'${String(v).replaceAll("'", "''")}'`;
}

/**
 * Restaure un export « kfm-base-v1 » dans une base SQLite NEUVE et contrôle le résultat :
 * intégrité SQLite, nombre de lignes et empreinte de chaque table identiques à l'export.
 * Produit aussi le fichier SQL à appliquer sur une nouvelle base D1.
 */
export async function restaurerBase(exportBase, cheminSqlite) {
  if (exportBase.format !== FORMAT_BASE) throw new Error(`Format d'export inconnu : ${exportBase.format}`);
  const db = new DatabaseSync(cheminSqlite);
  const sql = ["PRAGMA defer_foreign_keys = on;"]; // forme acceptée par D1
  try {
    db.exec("PRAGMA foreign_keys = OFF");
    db.exec("BEGIN");
    const tablesSchema = exportBase.schema.filter((s) => s.type === "table");
    for (const s of tablesSchema) {
      db.exec(s.sql);
      sql.push(`${s.sql};`);
    }
    for (const [nom, t] of Object.entries(exportBase.tables)) {
      if (t.lignes.length === 0) continue;
      const ins = db.prepare(`INSERT INTO ${quote(nom)} (${t.colonnes.map(quote).join(", ")}) VALUES (${t.colonnes.map(() => "?").join(", ")})`);
      for (const ligne of t.lignes) {
        ins.run(...ligne.map(decode));
        sql.push(`INSERT INTO ${quote(nom)} (${t.colonnes.map(quote).join(", ")}) VALUES (${ligne.map(sqlLitteral).join(", ")});`);
      }
    }
    for (const s of exportBase.schema.filter((s) => s.type !== "table")) {
      db.exec(s.sql);
      sql.push(`${s.sql};`);
    }
    db.exec("COMMIT");

    const controles = [];
    const integrite = db.prepare("PRAGMA integrity_check").get();
    controles.push({ controle: "integrite", ok: Object.values(integrite)[0] === "ok" });
    for (const [nom, t] of Object.entries(exportBase.tables)) {
      const lignes = db.prepare(`SELECT ${t.colonnes.map(quote).join(", ")} FROM ${quote(nom)} ORDER BY rowid`).all();
      const relues = lignes.map((r) => t.colonnes.map((c) => (r[c] instanceof Uint8Array ? { $b64: Buffer.from(r[c]).toString("base64") } : r[c])));
      const empreinte = await empreinteLignes(relues);
      controles.push({ controle: `table ${nom}`, ok: relues.length === t.lignes.length && empreinte === t.empreinte, lignes: relues.length });
    }
    return { controles, ok: controles.every((c) => c.ok), sql: sql.join("\n") + "\n" };
  } finally {
    db.close();
  }
}
