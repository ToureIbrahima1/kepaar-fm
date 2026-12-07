import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { chiffrer } from "../../services/sauvegarde/src/chiffrement.ts";
import { exporterBase, type BaseLecture } from "../../services/sauvegarde/src/export-base.ts";
import { copierFichier, rapprocher } from "../../services/sauvegarde/src/medias.ts";
import { s3Client, signV4 } from "../../services/sauvegarde/src/s3.ts";
import { dechiffrer, genererCles, restaurerBase } from "../../scripts/sauvegarde/lib.mjs";

/**
 * Chaîne complète de sauvegarde et de restauration, en local, avec des données FICTIVES
 * (base SQLite temporaire, stockage R2 et B2 simulés en mémoire). Ne prouve pas le
 * fonctionnement sur les vrais services : voir docs/SAUVEGARDES.md, « À vérifier ».
 */

const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "kfm-essai-sauvegarde-"));
after(() => fs.rmSync(dossier, { recursive: true, force: true }));
const ROOT = path.resolve(import.meta.dirname, "../..");

/** Adaptateur minimal « D1 » au-dessus de node:sqlite. */
function d1(db: DatabaseSync) {
  const stmt = (sql: string, values: unknown[] = []) => {
    const s = db.prepare(sql);
    return {
      all: async () => ({ results: s.all(...(values as never[])) }),
      first: async () => s.get(...(values as never[])) ?? null,
      run: async () => s.run(...(values as never[])),
    };
  };
  return { prepare: (sql: string) => ({ ...stmt(sql), bind: (...v: unknown[]) => stmt(sql, v) }) };
}

function baseFictive(fichier: string) {
  const db = new DatabaseSync(fichier);
  for (const m of fs.readdirSync(path.join(ROOT, "migrations")).sort()) db.exec(fs.readFileSync(path.join(ROOT, "migrations", m), "utf8"));
  db.exec(`CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)`);
  db.exec(`INSERT INTO d1_migrations (name) VALUES ('0001_schema.sql'), ('0002_sauvegarde_medias.sql')`);
  db.prepare("INSERT INTO users (id, email, display_name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)").run("u1", "essai@exemple.invalid", "Compte FICTIF « été » 🎙", "administrateur", "pbkdf2$fictif", "2026-12-01T00:00:00Z");
  db.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").run("h", "u1", 1, 2);
  db.prepare("INSERT INTO entries (type, id, slug, published, draft, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run("emission", "e1", "essai", JSON.stringify({ title: "Émission FICTIVE" }), null, "2026-12-01", "2026-12-01");
  db.exec("BEGIN");
  for (let i = 0; i < 1200; i++) db.prepare("INSERT INTO audit_log (at, action, summary, outcome) VALUES (?, ?, ?, 'ok')").run(`2026-12-01T00:00:${i}`, "essai", `ligne ${i} — d'apostrophe`);
  db.exec("COMMIT");
  return db;
}

test("export → chiffrement → déchiffrement → restauration : base identique, sessions exclues", async () => {
  const source = baseFictive(path.join(dossier, "source.sqlite"));
  const exportBase = await exporterBase(d1(source) as unknown as BaseLecture);
  assert.equal(exportBase.tables.audit_log.lignes.length, 1200);
  assert.equal(exportBase.tables.sessions.lignes.length, 0, "les sessions ne sont jamais sauvegardées");
  assert.equal(exportBase.tables.d1_migrations.lignes.length, 2);

  const phrase = "phrase-FICTIVE-de-test-uniquement";
  const { publicKey, privateKey } = genererCles(phrase, 2048); // 4096 en réel (plus lent)
  const fichier = await chiffrer(new TextEncoder().encode(JSON.stringify(exportBase)), publicKey);
  assert.equal(new TextDecoder().decode(fichier).includes("Compte FICTIF"), false, "le fichier ne contient rien en clair");

  const { clair } = dechiffrer(fichier, privateKey, phrase);
  const r = await restaurerBase(JSON.parse(clair.toString("utf8")), path.join(dossier, "restauree.sqlite"));
  assert.ok(r.ok, JSON.stringify(r.controles.filter((c) => !c.ok)));
  assert.match(r.sql, /^PRAGMA defer_foreign_keys = on;/);
  assert.match(r.sql, /Compte FICTIF « été » 🎙/);
  assert.match(r.sql, /d''apostrophe/);

  const restauree = new DatabaseSync(path.join(dossier, "restauree.sqlite"));
  assert.equal((restauree.prepare("SELECT display_name FROM users").get() as { display_name: string }).display_name, "Compte FICTIF « été » 🎙");
  assert.equal((restauree.prepare("SELECT COUNT(*) AS n FROM sessions").get() as { n: number }).n, 0);
  restauree.close();
  source.close();

  assert.throws(() => dechiffrer(fichier, privateKey, "mauvaise-phrase-secrete"));
  const altere = Uint8Array.from(fichier);
  altere[altere.length - 20] ^= 1;
  assert.throws(() => dechiffrer(altere, privateKey, phrase), "un fichier altéré est refusé");
});

/** R2 simulé en mémoire. */
function r2(objets: Map<string, Uint8Array>) {
  const corps = (b: Uint8Array) => new ReadableStream({ start: (c) => (c.enqueue(b), c.close()) });
  return {
    get: async (k: string) => (objets.has(k) ? { body: corps(objets.get(k)!), size: objets.get(k)!.length } : null),
    head: async (k: string) => (objets.has(k) ? { size: objets.get(k)!.length } : null),
  };
}

/** B2 (API S3) simulé : vérifie la signature et l'empreinte annoncée, comme le ferait B2. */
function b2(cle: { id: string; secret: string }, stock: Map<string, Uint8Array>) {
  const sha = (b: Uint8Array) => crypto.createHash("sha256").update(b).digest("hex");
  return async (url: string | URL | Request, init?: RequestInit) => {
    const h = Object.fromEntries(Object.entries(init!.headers as Record<string, string>));
    const { authorization, ...signes } = h;
    const attendu = await signV4({ method: init!.method!, url: String(url), headers: signes, region: "eu-central-003", accessKeyId: cle.id, secretAccessKey: cle.secret });
    if (authorization !== attendu.authorization) return new Response("SignatureDoesNotMatch", { status: 403 });
    const k = new URL(String(url)).pathname.split("/").slice(2).join("/");
    if (init!.method === "PUT") {
      const octets = new Uint8Array(await new Response(init!.body as BodyInit).arrayBuffer());
      if (Buffer.from(sha(octets), "hex").toString("base64") !== h["x-amz-checksum-sha256"]) return new Response("BadDigest", { status: 400 });
      stock.set(k, octets);
      return new Response(null, { status: 200, headers: { "x-amz-version-id": "v1" } });
    }
    const o = stock.get(k);
    if (!o) return new Response(null, { status: 404 });
    if (init!.method === "HEAD") return new Response(null, { status: 200, headers: { "content-length": String(o.length), "x-amz-checksum-sha256": Buffer.from(sha(o), "hex").toString("base64") } });
    return new Response(o as unknown as BodyInit, { status: 200 });
  };
}

test("fichiers : copie vérifiée, détection d'une copie altérée et d'un original perdu", async () => {
  const db = new DatabaseSync(":memory:");
  for (const m of fs.readdirSync(path.join(ROOT, "migrations")).sort()) db.exec(fs.readFileSync(path.join(ROOT, "migrations", m), "utf8"));
  const objets = new Map<string, Uint8Array>();
  const cles: string[] = [];
  for (let i = 0; i < 3; i++) {
    const key = `audio/${crypto.randomUUID()}.mp3`;
    const octets = crypto.randomBytes(50_000 + i);
    objets.set(key, octets);
    cles.push(key);
    db.prepare("INSERT INTO media (key, kind, filename, content_type, size, uploaded_at) VALUES (?, 'audio', 'essai-fictif.mp3', 'audio/mpeg', ?, '2026-12-01')").run(key, octets.length);
  }
  const stock = new Map<string, Uint8Array>();
  const cle = { id: "ID-FICTIF", secret: "SECRET-FICTIF" };
  const env = {
    db: d1(db) as unknown as D1Database,
    media: r2(objets) as unknown as R2Bucket,
    bucket: "compartiment-fictif",
    s3: s3Client({ endpoint: "https://b2.exemple.invalid", region: "eu-central-003", accessKeyId: cle.id, secretAccessKey: cle.secret }, b2(cle, stock) as typeof fetch),
  };

  let bilan = await rapprocher(env);
  assert.deepEqual(bilan.aCopier.sort(), [...cles].sort());
  for (const k of cles) assert.equal(await copierFichier(env, k), "copie");
  for (const k of cles) assert.deepEqual([...stock.get(k)!], [...objets.get(k)!], "copie identique octet pour octet");
  assert.equal((db.prepare("SELECT COUNT(*) AS n FROM media WHERE backup_state = 'verifie' AND sha256 = b2_sha256").get() as { n: number }).n, 3);
  assert.equal(await copierFichier(env, cles[0]), "deja_a_jour", "un doublon n'est pas recopié");

  // Mauvaise clé B2 : refus, rien n'est marqué comme sauvegardé.
  const mauvais = { ...env, s3: s3Client({ endpoint: "https://b2.exemple.invalid", region: "eu-central-003", accessKeyId: cle.id, secretAccessKey: "AUTRE" }, b2(cle, stock) as typeof fetch) };
  db.prepare("UPDATE media SET backup_state = 'a_sauvegarder' WHERE key = ?").run(cles[1]);
  await assert.rejects(copierFichier(mauvais, cles[1]));

  // Altération silencieuse de la copie B2 la plus anciennement vérifiée → détectée et relancée.
  db.prepare("UPDATE media SET backup_state = 'verifie', verified_at = '2000-01-01' WHERE key = ?").run(cles[2]);
  stock.get(cles[2])![10] ^= 0xff;
  bilan = await rapprocher(env);
  assert.deepEqual(bilan.corrompus, [cles[2]]);
  assert.ok(bilan.aCopier.includes(cles[2]));

  // Original perdu dans R2 → signalé.
  objets.delete(cles[0]);
  bilan = await rapprocher(env);
  assert.deepEqual(bilan.absentsR2, [cles[0]]);
  db.close();
});
