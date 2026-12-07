#!/usr/bin/env node
/**
 * Outil de récupération et de mise en service de l'administration (ligne de commande).
 *
 *   npm run admin:creer -- --email adresse@exemple --nom "Prénom Nom" [--distant]
 *       Crée un compte ADMINISTRATEUR sans mot de passe et affiche un lien d'invitation
 *       à usage unique (valable 7 jours) : la personne y choisit elle-même son mot de passe.
 *
 *   npm run admin:lien -- --email adresse@exemple [--distant]
 *       Récupération de compte : génère un lien de réinitialisation (24 heures) pour un
 *       compte existant et le réactive. Les liens précédents cessent de fonctionner.
 *
 * Par défaut, agit sur la base LOCALE de développement (.wrangler/). Avec --distant, agit
 * sur la base Cloudflare D1 en ligne (nécessite d'être connecté à Cloudflare avec wrangler,
 * par une personne autorisée). Aucun mot de passe n'est créé, affiché ni stocké par cet outil.
 */
import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [command, ...rest] = process.argv.slice(2);
const args = {};
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === "--distant") args.distant = true;
  else if (rest[i].startsWith("--")) args[rest[i].slice(2)] = rest[++i];
}

function stop(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

const email = String(args.email ?? "").trim().toLowerCase();
if (!/^[^\s@'"]+@[^\s@'"]+\.[^\s@'"]+$/.test(email)) stop("Indiquez une adresse e-mail valide avec --email.");
// En ligne, l'adresse du site doit être donnée explicitement (le domaine n'est pas encore choisi).
if (args.distant && !args.site) stop("Avec --distant, indiquez l'adresse réelle du site : --site https://…");
const site = args.site ?? "http://localhost:3000";
const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
const now = Date.now();

function d1(sql) {
  const dir = mkdtempSync(join(tmpdir(), "kepaar-admin-"));
  const file = join(dir, "requete.sql");
  writeFileSync(file, sql, "utf8");
  try {
    const result = spawnSync(
      process.execPath,
      ["node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB", args.distant ? "--remote" : "--local", "--file", file, "--json"],
      { encoding: "utf8", env: { ...process.env, WRANGLER_SEND_METRICS: "false" } },
    );
    if (result.status !== 0) stop(`La base n'a pas pu être modifiée :\n${result.stderr || result.stdout}`);
    return JSON.parse(result.stdout);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const token = randomBytes(32).toString("base64url");
const tokenHash = createHash("sha256").update(token).digest("hex");

if (command === "creer-administrateur") {
  const name = String(args.nom ?? "").trim();
  if (!name || name.length > 80) stop('Indiquez le nom de la personne avec --nom "Prénom Nom".');
  const existing = d1(`SELECT id FROM users WHERE email = ${q(email)};`)[0]?.results ?? [];
  if (existing.length > 0) stop("Un compte existe déjà avec cette adresse : utilisez « npm run admin:lien ».");
  const id = randomUUID();
  d1(
    `INSERT INTO users (id, email, display_name, role, password_hash, active, created_at, created_by) VALUES (${q(id)}, ${q(email)}, ${q(name)}, 'administrateur', NULL, 1, ${q(new Date().toISOString())}, 'ligne-de-commande');
INSERT INTO account_tokens (token_hash, user_id, purpose, created_at, created_by, expires_at) VALUES (${q(tokenHash)}, ${q(id)}, 'invitation', ${now}, 'ligne-de-commande', ${now + 7 * 24 * 3600_000});
INSERT INTO audit_log (at, user_id, user_label, action, entity_type, entity_id, summary, outcome) VALUES (${q(new Date().toISOString())}, NULL, 'ligne de commande', 'compte.creer', 'comptes', ${q(id)}, ${q(`Administrateur créé en ligne de commande : ${email}`)}, 'ok');`,
  );
  console.log(`\n✔ Compte administrateur créé pour ${email} (${args.distant ? "base en ligne" : "base locale"}).`);
  console.log("\nLien d'invitation, à usage unique, valable 7 jours — à transmettre par un moyen sûr :\n");
  console.log(`  ${site}/admin/reinitialisation/${token}\n`);
} else if (command === "reinitialiser") {
  const found = d1(`SELECT id FROM users WHERE email = ${q(email)};`)[0]?.results ?? [];
  if (found.length === 0) stop("Aucun compte avec cette adresse.");
  const id = found[0].id;
  d1(
    `UPDATE users SET active = 1 WHERE id = ${q(id)};
UPDATE account_tokens SET used_at = ${now} WHERE user_id = ${q(id)} AND used_at IS NULL;
INSERT INTO account_tokens (token_hash, user_id, purpose, created_at, created_by, expires_at) VALUES (${q(tokenHash)}, ${q(id)}, 'reinitialisation', ${now}, 'ligne-de-commande', ${now + 24 * 3600_000});
INSERT INTO audit_log (at, user_id, user_label, action, entity_type, entity_id, summary, outcome) VALUES (${q(new Date().toISOString())}, NULL, 'ligne de commande', 'compte.lien-reinitialisation', 'comptes', ${q(id)}, ${q(`Lien de réinitialisation généré en ligne de commande pour ${email}`)}, 'ok');`,
  );
  console.log(`\n✔ Lien de réinitialisation généré pour ${email} (${args.distant ? "base en ligne" : "base locale"}).`);
  console.log("\nLien à usage unique, valable 24 heures — à transmettre par un moyen sûr :\n");
  console.log(`  ${site}/admin/reinitialisation/${token}\n`);
} else {
  stop("Commande inconnue. Utilisez « creer-administrateur » ou « reinitialiser ».");
}
