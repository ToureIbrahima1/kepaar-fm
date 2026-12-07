import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

/**
 * Contrôle statique : chaque point d'entrée privé de l'administration vérifie LUI-MÊME
 * la session et le droit côté serveur (sans compter sur le proxy, ni sur une mise en
 * page, qui ne protègent rien à elles seules).
 */

const ROOT = path.resolve(import.meta.dirname, "../..");
const ADMIN = path.join(ROOT, "src/app/admin");
const GUARD = /\b(requireUser|userWith|requirePermission|currentUser)\(/;

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : [p];
  });
}
const rel = (p: string) => path.relative(ROOT, p).replaceAll("\\", "/");

/** Pages accessibles sans session (connexion, lien à usage unique vérifié en base). */
const PUBLIC_PAGES = new Set(["src/app/admin/login/page.tsx", "src/app/admin/reinitialisation/[jeton]/page.tsx"]);

test("chaque page privée de /admin vérifie la session ou le droit", () => {
  const pages = walk(ADMIN).filter((p) => p.endsWith("page.tsx"));
  assert.ok(pages.length >= 20, `trop peu de pages trouvées (${pages.length})`);
  const missing = pages.filter((p) => !PUBLIC_PAGES.has(rel(p)) && !GUARD.test(fs.readFileSync(p, "utf8"))).map(rel);
  assert.deepEqual(missing, []);
});

test("chaque route (API, fichiers) de /admin vérifie la session", () => {
  const routes = walk(ADMIN).filter((p) => /route\.tsx?$/.test(p));
  assert.ok(routes.length >= 2);
  const missing = routes.filter((p) => !/\bcurrentUser\(|\brequireUser\(/.test(fs.readFileSync(p, "utf8"))).map(rel);
  assert.deepEqual(missing, []);
});

test("l'aperçu des brouillons vérifie le droit de lecture du domaine affiché", () => {
  const page = fs.readFileSync(path.join(ADMIN, "apercu/[[...chemin]]/page.tsx"), "utf8");
  assert.match(page, /userWith\(area, "lire"\)/);
  assert.match(page, /previewQueries\(\(a\) => can\(user\.role, a, "lire"\)\)/);
});

test("chaque action serveur exportée vérifie la session ou le droit", () => {
  const files = walk(path.join(ROOT, "src")).filter((p) => /\.tsx?$/.test(p) && /^["']use server["']/m.test(fs.readFileSync(p, "utf8")));
  assert.deepEqual(files.map(rel), ["src/app/admin/actions.ts"], "nouvelles actions serveur à vérifier");

  const source = fs.readFileSync(files[0], "utf8");
  // Découpe en fonctions de premier niveau : nom → corps.
  const starts = [...source.matchAll(/^(export )?async function (\w+)/gm)].map((m) => ({ name: m[2], exported: Boolean(m[1]), index: m.index! }));
  const bodies = new Map(starts.map((s, i) => [s.name, source.slice(s.index, starts[i + 1]?.index ?? source.length)]));

  // Une fonction est protégée si elle appelle un garde, ou une fonction interne protégée.
  const guarded = new Set<string>();
  for (let changed = true; changed; ) {
    changed = false;
    for (const [name, body] of bodies) {
      if (guarded.has(name)) continue;
      if (GUARD.test(body) || [...guarded].some((g) => new RegExp(`\\b${g}\\(`).test(body.slice(name.length + 15)))) {
        guarded.add(name);
        changed = true;
      }
    }
  }
  // Sans session par nature : connexion, déconnexion, choix du mot de passe par lien à usage unique.
  const PUBLIC_ACTIONS = new Set(["loginAction", "logoutAction", "setPasswordWithTokenAction"]);
  const exported = starts.filter((s) => s.exported).map((s) => s.name);
  assert.ok(exported.length >= 15, `trop peu d'actions trouvées (${exported.length})`);
  assert.deepEqual(exported.filter((n) => !PUBLIC_ACTIONS.has(n) && !guarded.has(n)), []);
  assert.match(bodies.get("setPasswordWithTokenAction")!, /findValidToken\(/);
  assert.match(bodies.get("setPasswordWithTokenAction")!, /consumeToken\(/);
});

test("le proxy n'intervient pas sur /admin (aucune sécurité n'en dépend)", () => {
  const proxy = fs.readFileSync(path.join(ROOT, "src/proxy.ts"), "utf8");
  const matcher = /matcher:\s*\[([^\]]*)\]/.exec(proxy)?.[1] ?? "";
  assert.doesNotMatch(matcher, /admin/);
});

test("la route publique des fichiers vérifie la publication avant de servir", () => {
  const route = fs.readFileSync(path.join(ROOT, "src/app/media/[...key]/route.ts"), "utf8");
  assert.match(route, /isPublishedMedia\(key\)/);
  const before = route.indexOf("isPublishedMedia(key)");
  assert.ok(before > 0 && before < route.indexOf("serveMedia(request"));
});
