#!/usr/bin/env node
/**
 * Tests de sécurité de bout en bout (HTTP), sur un serveur LOCAL en marche :
 *   npm run cf:build && npm run cf:preview      (moteur Workers, comme en production)
 *   npm run test:integration -- --site http://localhost:8787
 *
 * Ce que fait le script, avec des données FICTIVES uniquement :
 * 1. crée dans la base LOCALE (.wrangler/) un compte fictif par rôle, SANS mot de passe,
 *    et lui ouvre une session temporaire (jeton aléatoire, jamais affiché) ;
 * 2. crée des contenus et fichiers d'essai par les vraies routes et actions serveur ;
 * 3. vérifie les accès anonymes, sans permission et autorisés, en contournant l'interface
 *    (appels directs aux pages, routes, fichiers et actions serveur) ;
 * 4. supprime TOUT ce qu'il a créé (contenus, fichiers, comptes, sessions, lignes du journal).
 * Refuse de s'exécuter sur une autre adresse que localhost / 127.0.0.1.
 */
import { spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);
const { encodeReply } = require("next/dist/compiled/react-server-dom-turbopack/client.node.js");

const ROOT = path.resolve(import.meta.dirname, "../..");
const argSite = process.argv.indexOf("--site");
const SITE = (argSite > 0 ? process.argv[argSite + 1] : "http://localhost:8787").replace(/\/$/, "");
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(SITE)) throw new Error("Tests réservés à un serveur local (localhost).");
const RUN = randomBytes(3).toString("hex");
const MARK = `ESSAI-SECURITE-${RUN}`;

/* ------------------------------ Base locale ------------------------------ */

function d1(sql) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kfm-securite-"));
  const file = path.join(dir, "requete.sql");
  fs.writeFileSync(file, sql, "utf8");
  try {
    const r = spawnSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB", "--local", "--file", file, "--json"], {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    });
    if (r.status !== 0) throw new Error(`d1 : ${r.stderr || r.stdout}`);
    return JSON.parse(r.stdout).flatMap((x) => x.results ?? []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
const q = (v) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`);

/* ------------------------------ Résultats ------------------------------ */

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "OK    " : "ÉCHEC "} ${name}${ok || !detail ? "" : ` — ${detail}`}`);
}

/* ------------------------------ HTTP ------------------------------ */

const sessions = {};
async function http(method, url, { as, headers = {}, body, redirect = "manual" } = {}) {
  const h = { ...headers };
  if (as) h.cookie = `kfm_session=${sessions[as]}`;
  return fetch(SITE + url, { method, headers: h, body, redirect });
}

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, ".next/server/server-reference-manifest.json"), "utf8"));
/** Identifiant d'une action et une page (sans paramètre) qui la charge, d'après le manifeste. */
function actionRef(name) {
  for (const [id, entry] of Object.entries(manifest.node ?? {})) {
    if (entry.exportedName !== name) continue;
    const pages = Object.keys(entry.workers ?? {})
      .filter((w) => w.startsWith("app/admin") && w.endsWith("/page") && !w.includes("["))
      .map((w) => w.slice(3, -5).replace(/\/\([^)]+\)/g, "").replace(/\/$/, "") || "/admin");
    if (pages.length) return { id, page: pages[0] };
  }
  throw new Error(`Action serveur introuvable dans le manifeste : ${name}`);
}

/** Appel direct d'une action serveur (comme le navigateur, sans passer par l'interface). */
async function action(name, fields, { as } = {}) {
  const ref = actionRef(name);
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) for (const x of [].concat(v)) fd.append(k, x);
  const body = await encodeReply([{}, fd]);
  const res = await http("POST", ref.page, { as, body, headers: { "Next-Action": ref.id, Origin: SITE, Accept: "text/x-component" } });
  return { status: res.status, redirect: res.headers.get("x-action-redirect"), text: await res.text() };
}

const DENIED_ACTION = "droits nécessaires";
const DENIED_PAGE = "Vous n’avez pas accès à cette rubrique";

/* ------------------------------ Fichiers d'essai ------------------------------ */

// PNG 1×1 valide + octets aléatoires après la fin (contenu différent à chaque fois).
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const fakePng = () => Buffer.concat([PNG, randomBytes(64)]);
const fakeMp3 = () => Buffer.concat([Buffer.from("ID3"), randomBytes(120_000)]);

async function uploadImage(as, bytes) {
  const res = await http("POST", "/admin/api/televersement?op=image", { as, body: bytes, headers: { Origin: SITE, "X-Filename": "essai-fictif.png" } });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

async function uploadAudio(as, bytes) {
  const start = await http("POST", "/admin/api/televersement?op=start", {
    as,
    headers: { Origin: SITE, "Content-Type": "application/json" },
    body: JSON.stringify({ filename: "essai-fictif.mp3", size: bytes.length, head: bytes.subarray(0, 64).toString("base64url") }),
  });
  if (start.status !== 200) return { status: start.status };
  const s = await start.json();
  const part = await http("POST", `/admin/api/televersement?op=part&key=${encodeURIComponent(s.key)}&uploadId=${encodeURIComponent(s.uploadId)}&n=1`, { as, body: bytes, headers: { Origin: SITE } });
  const p = await part.json();
  const done = await http("POST", "/admin/api/televersement?op=complete", {
    as,
    headers: { Origin: SITE, "Content-Type": "application/json" },
    body: JSON.stringify({ key: s.key, uploadId: s.uploadId, parts: [p], filename: "essai-fictif.mp3" }),
  });
  return { status: done.status, data: await done.json() };
}

const sha = (b) => createHash("sha256").update(b).digest("hex");
async function getBytes(url, as) {
  const res = await http("GET", url, { as });
  return { status: res.status, headers: res.headers, bytes: Buffer.from(await res.arrayBuffer()) };
}

/* ------------------------------ Scénario ------------------------------ */

const ROLES = ["administrateur", "editeur", "contributeur", "soutien", "contacts"];
const created = { entries: [], media: [] };
let auditStart = 0;

async function setup() {
  auditStart = d1("SELECT COALESCE(MAX(id), 0) AS n FROM audit_log")[0].n;
  const now = Date.now();
  const lines = [];
  for (const role of [...ROLES, "desactive", "expire"]) {
    const id = `essai-securite-${RUN}-${role}`;
    const token = randomBytes(32).toString("base64url");
    sessions[role] = token;
    const realRole = ROLES.includes(role) ? role : "administrateur";
    lines.push(
      `INSERT INTO users (id, email, display_name, role, password_hash, active, created_at, created_by) VALUES (${q(id)}, ${q(`${role}.${RUN}@exemple.invalid`)}, ${q(`Compte FICTIF ${role}`)}, ${q(realRole)}, NULL, ${role === "desactive" ? 0 : 1}, ${q(new Date().toISOString())}, 'tests');`,
      `INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (${q(sha(token))}, ${q(id)}, ${now}, ${role === "expire" ? now - 1000 : now + 3600_000});`,
    );
  }
  d1(lines.join("\n"));
}

async function cleanup() {
  for (const [type, id] of created.entries.reverse()) {
    await action("entryCommandAction", { type, id, command: "supprimer" }, { as: "administrateur" }).catch(() => {});
  }
  const leftovers = d1(`SELECT key FROM media WHERE uploaded_by LIKE 'essai-securite-${RUN}-%'`).map((r) => r.key);
  for (const key of leftovers) {
    spawnSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "r2", "object", "delete", `kepaar-fm-medias/${key}`, "--local"], {
      cwd: ROOT,
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    });
  }
  d1(
    [
      `DELETE FROM media WHERE uploaded_by LIKE 'essai-securite-${RUN}-%';`,
      `DELETE FROM entries WHERE published LIKE '%${MARK}%' OR draft LIKE '%${MARK}%';`,
      `DELETE FROM sessions WHERE user_id LIKE 'essai-securite-${RUN}-%';`,
      `DELETE FROM users WHERE id LIKE 'essai-securite-${RUN}-%';`,
      `DELETE FROM login_throttle WHERE key LIKE '%${RUN}%';`,
      `DELETE FROM audit_log WHERE id > ${auditStart};`,
    ].join("\n"),
  );
  const rest = d1(
    `SELECT (SELECT COUNT(*) FROM users WHERE id LIKE 'essai-securite-%') u, (SELECT COUNT(*) FROM media WHERE uploaded_by LIKE 'essai-securite-%') m, (SELECT COUNT(*) FROM entries WHERE published LIKE '%ESSAI-SECURITE%' OR draft LIKE '%ESSAI-SECURITE%') e`,
  )[0];
  check("nettoyage : aucun compte, fichier ni contenu d'essai restant", rest.u === 0 && rest.m === 0 && rest.e === 0, JSON.stringify(rest));
}

async function run() {
  await setup();

  /* --- Téléversement : authentification, origine, rôle --- */
  let r = await http("POST", "/admin/api/televersement?op=image", { body: fakePng(), headers: { Origin: SITE } });
  check("envoi de fichier anonyme refusé (401)", r.status === 401);
  r = await http("POST", "/admin/api/televersement?op=image", { as: "administrateur", body: fakePng(), headers: { Origin: "https://autre-site.invalid" } });
  check("envoi depuis un autre site refusé (403)", r.status === 403);
  check("envoi d'image refusé au rôle « contacts » (403)", (await uploadImage("contacts", fakePng())).status === 403);
  check("envoi audio refusé au rôle « soutien » (403)", (await uploadAudio("soutien", fakeMp3())).status === 403);
  check("session d'un compte désactivé refusée (401)", (await uploadImage("desactive", fakePng())).status === 401);
  check("session expirée refusée (401)", (await uploadImage("expire", fakePng())).status === 401);
  r = await http("POST", "/admin/api/televersement?op=image", { as: "administrateur", body: Buffer.from("<svg onload=alert(1)>"), headers: { Origin: SITE } });
  check("faux fichier image refusé (415)", r.status === 415);

  const imgPublic = fakePng();
  const imgDraft = fakePng();
  const imgOrphan = fakePng();
  const mp3 = fakeMp3();
  const A = await uploadImage("administrateur", imgPublic);
  const B = await uploadImage("editeur", imgDraft);
  const D = await uploadImage("contributeur", imgOrphan);
  const E = await uploadAudio("administrateur", mp3);
  check("envois autorisés réussis (images et audio)", [A, B, D, E].every((x) => x.status === 200), JSON.stringify([A, B, D, E].map((x) => x.status)));
  const keyOf = (x) => x.data.src.replace("/media/", "");
  created.media.push(...[A, B, D, E].map(keyOf));

  /* --- Contenus d'essai par les vraies actions serveur --- */
  const pub = await action("saveEmissionAction", { title: `${MARK} publiée`, coverSrc: A.data.src, coverWidth: "1", coverHeight: "1", intent: "publier" }, { as: "administrateur" });
  const pubId = /\/admin\/emissions\/([^?;]+)/.exec(pub.redirect ?? "")?.[1];
  const draft = await action("saveEmissionAction", { title: `${MARK} brouillon`, coverSrc: B.data.src, intent: "brouillon" }, { as: "editeur" });
  const draftId = /\/admin\/emissions\/([^?;]+)/.exec(draft.redirect ?? "")?.[1];
  check("création d'émissions par action serveur (publiée et brouillon)", Boolean(pubId && draftId), `${pub.status} ${pub.redirect} / ${draft.status} ${draft.redirect}`);
  if (pubId) created.entries.push(["emission", pubId]);
  if (draftId) created.entries.push(["emission", draftId]);
  const rec = await action(
    "saveRecordingAction",
    { title: `${MARK} enregistrement`, emissionId: pubId ?? "", broadcastDate: "2026-12-01", audioSrc: E.data.src, audioSize: String(mp3.length), audioMime: "audio/mpeg", intent: "publier" },
    { as: "administrateur" },
  );
  const recId = /\/admin\/archives\/([^?;]+)/.exec(rec.redirect ?? "")?.[1];
  check("création d'un enregistrement publié par action serveur", Boolean(recId), `${rec.status} ${rec.redirect}`);
  if (recId) created.entries.push(["enregistrement", recId]);

  /* --- Fichiers : adresse publique --- */
  let g = await getBytes(A.data.src);
  check("image publiée : accessible au public, identique à l'original", g.status === 200 && sha(g.bytes) === sha(imgPublic));
  check("image publiée : cache public court (5 min)", g.headers.get("cache-control") === "public, max-age=300", g.headers.get("cache-control"));
  g = await getBytes(B.data.src);
  check("image d'un brouillon : 404 pour le public", g.status === 404);
  g = await getBytes(B.data.src, "administrateur");
  check("image d'un brouillon : 404 à l'adresse publique même avec une session", g.status === 404);
  check("fichier non utilisé : 404 pour le public", (await getBytes(D.data.src)).status === 404);
  g = await getBytes(E.data.src);
  check("audio publié : accessible au public, identique à l'original", g.status === 200 && sha(g.bytes) === sha(mp3));
  r = await http("GET", E.data.src, { headers: { Range: "bytes=100-199" } });
  check("audio publié : lecture partielle (206, 100 octets)", r.status === 206 && (await r.arrayBuffer()).byteLength === 100);
  for (const bad of ["/media/..%2F..%2Fwrangler.jsonc", "/media/images/x.png", `/media/${keyOf(A)}.svg`, "/media/audio/../images/x"]) {
    check(`adresse de fichier invalide refusée : ${bad}`, (await http("GET", bad)).status === 404);
  }

  /* --- Fichiers : adresse protégée de l'administration --- */
  const adminSrc = (x) => x.data.src.replace("/media/", "/admin/media/");
  check("adresse protégée : anonyme refusé (401)", (await getBytes(adminSrc(B))).status === 401);
  for (const role of ["administrateur", "editeur", "contributeur"]) {
    g = await getBytes(adminSrc(B), role);
    check(`brouillon visible dans l'administration par « ${role} »`, g.status === 200 && sha(g.bytes) === sha(imgDraft));
  }
  check("adresse protégée : jamais en cache, jamais indexée", g.headers.get("cache-control") === "private, no-store" && /noindex/.test(g.headers.get("x-robots-tag") ?? ""));
  for (const role of ["soutien", "contacts"]) check(`brouillon d'émission refusé au rôle « ${role} » (404)`, (await getBytes(adminSrc(B), role)).status === 404);
  check("fichier non utilisé : visible par la personne qui l'a envoyé", (await getBytes(adminSrc(D), "contributeur")).status === 200);
  check("fichier non utilisé : refusé à un autre éditeur", (await getBytes(adminSrc(D), "editeur")).status === 404);
  check("fichier non utilisé : visible par un administrateur", (await getBytes(adminSrc(D), "administrateur")).status === 200);
  check("adresse protégée : compte désactivé refusé (401)", (await getBytes(adminSrc(A), "desactive")).status === 401);

  /* --- Pages de l'administration --- */
  const privatePages = ["/admin", "/admin/emissions", "/admin/intervenants", "/admin/archives", "/admin/contenus/textes", "/admin/contenus/contact", "/admin/contenus/soutien", "/admin/comptes", "/admin/journal", "/admin/sauvegardes", "/admin/mon-compte", "/admin/apercu", `/admin/emissions/${draftId}`, `/admin/apercu/emissions`];
  for (const p of privatePages) {
    const res = await http("GET", p);
    const text = await res.text();
    const loc = res.headers.get("location") ?? "";
    check(`page ${p} : anonyme renvoyé vers la connexion, sans contenu privé`, [302, 303, 307].includes(res.status) && loc.includes("/admin/login") && !text.includes(MARK), `${res.status} ${loc}`);
  }
  const deniedFor = [
    ["soutien", "/admin/emissions"],
    ["contacts", "/admin/archives"],
    ["contributeur", "/admin/comptes"],
    ["editeur", "/admin/comptes"],
    ["contributeur", "/admin/journal"],
    ["editeur", "/admin/sauvegardes"],
    ["soutien", "/admin/contenus/contact"],
    ["contacts", "/admin/contenus/soutien"],
    ["soutien", `/admin/emissions/${draftId}`],
    ["soutien", "/admin/apercu/emissions"],
    ["contacts", `/admin/apercu/emissions`],
  ];
  for (const [role, p] of deniedFor) {
    const text = await (await http("GET", p, { as: role })).text();
    check(`page ${p} refusée au rôle « ${role} », sans contenu`, text.includes(DENIED_PAGE) && !text.includes(MARK));
  }
  let text = await (await http("GET", "/admin/apercu/emissions", { as: "contributeur" })).text();
  check("aperçu : le contributeur voit le brouillon, avec l'adresse protégée du fichier", text.includes(`${MARK} brouillon`) && text.includes(adminSrc(B)) && !text.includes(`"${B.data.src}"`));
  text = await (await http("GET", "/emissions")).text();
  check("site public : l'émission publiée apparaît, pas le brouillon", text.includes(`${MARK} publiée`) && !text.includes(`${MARK} brouillon`));
  const adminRes = await http("GET", "/admin/emissions", { as: "editeur" });
  check("administration : en-têtes noindex et sans cache", /noindex/.test(adminRes.headers.get("x-robots-tag") ?? "") && /no-store/.test(adminRes.headers.get("cache-control") ?? ""));

  /* --- Actions serveur appelées directement (interface contournée) --- */
  let a = await action("entryCommandAction", { type: "emission", id: draftId, command: "publier" }, { as: "contributeur" });
  check("action : le contributeur ne peut pas publier", a.text.includes(DENIED_ACTION));
  a = await action("entryCommandAction", { type: "emission", id: pubId, command: "supprimer" }, { as: "contributeur" });
  check("action : le contributeur ne peut pas supprimer", a.text.includes(DENIED_ACTION));
  a = await action("saveEmissionAction", { id: pubId, title: `${MARK} piratée`, intent: "publier" }, { as: "soutien" });
  check("action : le rôle « soutien » ne peut pas modifier une émission", a.text.includes(DENIED_ACTION));
  a = await action("saveContactAction", { email: "pirate@exemple.invalid", intent: "publier" }, { as: "soutien" });
  check("action : le rôle « soutien » ne peut pas modifier les coordonnées", a.text.includes(DENIED_ACTION));
  a = await action("saveSupportAction", { message: "x", intent: "publier" }, { as: "contacts" });
  check("action : le rôle « contacts » ne peut pas modifier la rubrique Soutenir", a.text.includes(DENIED_ACTION));
  a = await action("createUserAction", { email: `pirate.${RUN}@exemple.invalid`, displayName: "Pirate", role: "administrateur" }, { as: "editeur" });
  check("action : un éditeur ne peut pas créer de compte", a.text.includes(DENIED_ACTION));
  a = await action("updateUserAction", { id: `essai-securite-${RUN}-contributeur`, displayName: "x", role: "administrateur", active: "on" }, { as: "contributeur" });
  check("action : un contributeur ne peut pas s'attribuer le rôle administrateur", a.text.includes(DENIED_ACTION));
  a = await action("cleanupOrphansAction", {}, { as: "editeur" });
  check("action : un éditeur ne peut pas lancer le nettoyage des fichiers", a.text.includes(DENIED_ACTION));
  a = await action("entryCommandAction", { type: "emission", id: pubId, command: "supprimer" });
  check("action : anonyme renvoyé vers la connexion, rien n'est modifié", (a.redirect ?? "").includes("/admin/login"), `${a.status} ${a.redirect}`);
  a = await action("entryCommandAction", { type: "emission", id: pubId, command: "supprimer" }, { as: "desactive" });
  check("action : compte désactivé renvoyé vers la connexion", (a.redirect ?? "").includes("/admin/login"), `${a.status} ${a.redirect}`);
  text = await (await http("GET", "/emissions")).text();
  check("après les tentatives refusées, le site public est inchangé", text.includes(`${MARK} publiée`) && !text.includes("piratée"));
  const role = d1(`SELECT role FROM users WHERE id = 'essai-securite-${RUN}-contributeur'`)[0]?.role;
  check("après les tentatives refusées, le rôle du contributeur est inchangé", role === "contributeur");

  /* --- Journal --- */
  const refusals = d1(`SELECT user_id, action FROM audit_log WHERE id > ${auditStart} AND outcome = 'refuse'`);
  const by = (r) => refusals.filter((x) => x.user_id === `essai-securite-${RUN}-${r}`).length;
  check(
    "journal : chaque refus est inscrit avec le compte concerné",
    by("contributeur") >= 4 && by("soutien") >= 5 && by("contacts") >= 4 && by("editeur") >= 5,
    JSON.stringify({ contributeur: by("contributeur"), soutien: by("soutien"), contacts: by("contacts"), editeur: by("editeur") }),
  );

  /* --- Dépublication : le fichier cesse immédiatement d'être public --- */
  a = await action("entryCommandAction", { type: "emission", id: pubId, command: "depublier" }, { as: "editeur" });
  check("dépublication autorisée pour l'éditeur", !a.text.includes(DENIED_ACTION), a.text.slice(0, 120));
  check("après dépublication : image de l'émission 404 pour le public", (await getBytes(A.data.src)).status === 404);
  check("après dépublication : audio de son enregistrement 404 pour le public", (await getBytes(E.data.src)).status === 404);
  check("après dépublication : toujours visible dans l'administration", (await getBytes(adminSrc(A), "editeur")).status === 200);
}

try {
  await run();
} catch (e) {
  check("déroulement du scénario", false, e.stack ?? String(e));
} finally {
  try {
    await cleanup();
  } catch (e) {
    check("nettoyage", false, String(e));
  }
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} vérifications réussies.`);
process.exitCode = failed.length === 0 ? 0 : 1;
