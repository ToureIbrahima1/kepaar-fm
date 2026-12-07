import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/cloudflare";
import { audit } from "./audit";
import { DUMMY_HASH, newToken, normalizeEmail, tokenHash, verifyPassword } from "./password";
import { can, type Action, type Area } from "./permissions";
import { SESSION_COOKIE } from "./session-cookie";
import { EMAIL_RULE, IP_RULE, isLocked, registerFailure, type ThrottleRule, type ThrottleState } from "./throttle";
import { getUserForLogin, touchLogin, toUser, type AdminUser } from "./users";

/**
 * Authentification de l'administration.
 *
 * - Session : jeton aléatoire dans un cookie HttpOnly, SameSite=Strict, Secure, limité à
 *   /admin, valable 8 heures ; seule son empreinte SHA-256 est stockée en base.
 * - Connexion : message d'erreur unique (ne révèle pas si l'adresse existe), blocage
 *   temporaire après des échecs répétés (par adresse e-mail et par adresse IP).
 * - Autorisation : chaque page et chaque action vérifie le rôle CÔTÉ SERVEUR.
 */

export const SESSION_LIFETIME_MS = 8 * 3600_000;

async function cookieStoreSet(token: string, expires: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/admin",
    expires,
  });
}

/** Compte connecté, ou null (mis en cache pour la durée de la requête). */
export const currentUser = cache(async (): Promise<AdminUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const row = await (await db())
    .prepare(
      "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ? AND s.expires_at > ? AND u.active = 1",
    )
    .bind(await tokenHash(token), Date.now())
    .first<Parameters<typeof toUser>[0]>();
  return row ? toUser(row) : null;
});

/** Page protégée : redirige vers la connexion si personne n'est connecté. */
export async function requireUser(): Promise<AdminUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export class PermissionError extends Error {
  constructor() {
    super("Vous n’avez pas les droits nécessaires pour cette opération.");
  }
}

/**
 * Vérifie un droit côté serveur. En cas de refus, l'inscrit au journal et lève une
 * `PermissionError` (les actions la transforment en message d'erreur).
 */
export async function requirePermission(area: Area, action: Action, entityId?: string): Promise<AdminUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, area, action)) {
    await audit({ user, action: `${area}.${action}`, entityType: area, entityId, summary: "Opération refusée : droits insuffisants", outcome: "refuse" });
    throw new PermissionError();
  }
  return user;
}

/** Variante pour l'affichage d'une page : `allowed: false` au lieu d'une erreur (refus journalisé). */
export async function userWith(area: Area, action: Action): Promise<{ user: AdminUser; allowed: boolean }> {
  const user = await requireUser();
  const allowed = can(user.role, area, action);
  if (!allowed) {
    await audit({ user, action: `${area}.${action}`, entityType: area, summary: "Accès à une page refusé : droits insuffisants", outcome: "refuse" });
  }
  return { user, allowed };
}

/* ------------------------------ Connexion ------------------------------ */

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

type ThrottleRow = { failures: number; window_start: number; locked_until: number | null };

async function readThrottle(key: string): Promise<ThrottleState | null> {
  const row = await (await db()).prepare("SELECT * FROM login_throttle WHERE key = ?").bind(key).first<ThrottleRow>();
  return row ? { failures: row.failures, windowStart: row.window_start, lockedUntil: row.locked_until } : null;
}

async function recordFailure(key: string, rule: ThrottleRule) {
  const next = registerFailure(await readThrottle(key), Date.now(), rule);
  await (await db())
    .prepare(
      `INSERT INTO login_throttle (key, failures, window_start, locked_until) VALUES (?, ?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET failures = excluded.failures, window_start = excluded.window_start, locked_until = excluded.locked_until`,
    )
    .bind(key, next.failures, next.windowStart, next.lockedUntil)
    .run();
}

export const LOGIN_ERROR = "Adresse e-mail ou mot de passe incorrect.";
export const LOGIN_LOCKED = "Trop de tentatives. Pour votre sécurité, la connexion est suspendue pendant 15 minutes.";

export async function login(emailInput: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = normalizeEmail(emailInput);
  const ip = await clientIp();
  const emailKey = `email:${email}`;
  const ipKey = `ip:${ip}`;
  const now = Date.now();
  if (isLocked(await readThrottle(emailKey), now) || isLocked(await readThrottle(ipKey), now)) {
    await audit({ action: "connexion", summary: `Connexion bloquée (tentatives répétées) pour ${email}`, outcome: "refuse" });
    return { ok: false, error: LOGIN_LOCKED };
  }

  const found = email && password ? await getUserForLogin(email) : null;
  // Même calcul que l'adresse existe ou non : le temps de réponse ne révèle rien.
  const valid = await verifyPassword(password, found?.passwordHash ?? DUMMY_HASH);
  if (!found || !valid || !found.user.active || !found.passwordHash) {
    await recordFailure(emailKey, EMAIL_RULE);
    await recordFailure(ipKey, IP_RULE);
    await audit({ user: found?.user ?? null, action: "connexion", summary: `Échec de connexion pour ${email || "(adresse vide)"}`, outcome: "echec" });
    return { ok: false, error: LOGIN_ERROR };
  }

  const token = newToken();
  const expires = new Date(now + SESSION_LIFETIME_MS);
  const database = await db();
  await database.batch([
    database.prepare("DELETE FROM login_throttle WHERE key = ?").bind(emailKey),
    database.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now),
    database
      .prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await tokenHash(token), found.user.id, now, expires.getTime()),
  ]);
  await touchLogin(found.user.id);
  await cookieStoreSet(token, expires);
  await audit({ user: found.user, action: "connexion", summary: "Connexion réussie" });
  return { ok: true };
}

/** Ouvre une session juste après le choix du mot de passe (lien d'invitation ou de réinitialisation). */
export async function openSession(user: AdminUser) {
  const token = newToken();
  const now = Date.now();
  const expires = new Date(now + SESSION_LIFETIME_MS);
  await (await db())
    .prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
    .bind(await tokenHash(token), user.id, now, expires.getTime())
    .run();
  await touchLogin(user.id);
  await cookieStoreSet(token, expires);
}

export async function logout() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const user = await currentUser();
  if (token) await (await db()).prepare("DELETE FROM sessions WHERE id_hash = ?").bind(await tokenHash(token)).run();
  store.delete({ name: SESSION_COOKIE, path: "/admin" });
  if (user) await audit({ user, action: "deconnexion", summary: "Déconnexion" });
}

/** Ferme toutes les sessions d'un compte (désactivation, changement de rôle). */
export async function closeSessionsOf(userId: string) {
  await (await db()).prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId).run();
}
