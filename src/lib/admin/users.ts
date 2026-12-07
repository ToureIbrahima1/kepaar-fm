import { db } from "@/lib/cloudflare";
import { newToken, tokenHash } from "./password";
import type { Role } from "./permissions";

/** Comptes de l'administration et liens à usage unique (invitation, réinitialisation). */

export type AdminUser = {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  active: boolean;
  hasPassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  passwordChangedAt: string | null;
};

type UserRow = {
  id: string;
  email: string;
  display_name: string;
  role: Role;
  password_hash: string | null;
  active: number;
  created_at: string;
  last_login_at: string | null;
  password_changed_at: string | null;
};

export const toUser = (r: UserRow): AdminUser => ({
  id: r.id,
  email: r.email,
  displayName: r.display_name,
  role: r.role,
  active: r.active === 1,
  hasPassword: r.password_hash !== null,
  createdAt: r.created_at,
  lastLoginAt: r.last_login_at,
  passwordChangedAt: r.password_changed_at,
});

export async function listUsers(): Promise<AdminUser[]> {
  const { results } = await (await db()).prepare("SELECT * FROM users ORDER BY display_name").all<UserRow>();
  return results.map(toUser);
}

export async function getUser(id: string): Promise<AdminUser | null> {
  const row = await (await db()).prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
  return row ? toUser(row) : null;
}

/** Compte et empreinte du mot de passe (connexion seulement). */
export async function getUserForLogin(email: string): Promise<{ user: AdminUser; passwordHash: string | null } | null> {
  const row = await (await db()).prepare("SELECT * FROM users WHERE email = ?").bind(email).first<UserRow>();
  return row ? { user: toUser(row), passwordHash: row.password_hash } : null;
}

export async function emailTaken(email: string): Promise<boolean> {
  return (await (await db()).prepare("SELECT 1 AS x FROM users WHERE email = ?").bind(email).first()) !== null;
}

/** Nouveau compte, SANS mot de passe : la personne le choisit elle-même avec son lien d'invitation. */
export async function createUser(input: { email: string; displayName: string; role: Role }, createdBy: string): Promise<string> {
  const id = crypto.randomUUID();
  await (await db())
    .prepare("INSERT INTO users (id, email, display_name, role, password_hash, active, created_at, created_by) VALUES (?, ?, ?, ?, NULL, 1, ?, ?)")
    .bind(id, input.email, input.displayName, input.role, new Date().toISOString(), createdBy)
    .run();
  return id;
}

export async function updateUser(id: string, patch: { displayName: string; role: Role; active: boolean }) {
  await (await db())
    .prepare("UPDATE users SET display_name = ?, role = ?, active = ? WHERE id = ?")
    .bind(patch.displayName, patch.role, patch.active ? 1 : 0, id)
    .run();
}

export async function deleteUser(id: string) {
  await (await db()).prepare("DELETE FROM users WHERE id = ?").bind(id).run();
}

export async function countActiveAdmins(): Promise<number> {
  const row = await (await db())
    .prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'administrateur' AND active = 1")
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export async function setPasswordHash(id: string, hash: string) {
  const database = await db();
  await database.batch([
    database.prepare("UPDATE users SET password_hash = ?, password_changed_at = ? WHERE id = ?").bind(hash, new Date().toISOString(), id),
    // Un nouveau mot de passe ferme toutes les sessions ouvertes et invalide les liens en attente.
    database.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id),
    database.prepare("UPDATE account_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL").bind(Date.now(), id),
  ]);
}

export async function touchLogin(id: string) {
  await (await db()).prepare("UPDATE users SET last_login_at = ? WHERE id = ?").bind(new Date().toISOString(), id).run();
}

/* ------------------------------ Liens à usage unique ------------------------------ */

export type TokenPurpose = "invitation" | "reinitialisation";
export const TOKEN_LIFETIME_MS: Record<TokenPurpose, number> = {
  invitation: 7 * 24 * 3600_000,
  reinitialisation: 24 * 3600_000,
};

/** Crée un lien et renvoie le jeton brut (montré une seule fois ; seule son empreinte est stockée). */
export async function createAccountToken(userId: string, purpose: TokenPurpose, createdBy: string): Promise<string> {
  const token = newToken();
  const now = Date.now();
  const database = await db();
  await database.batch([
    // Un seul lien valide à la fois par compte.
    database.prepare("UPDATE account_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL").bind(now, userId),
    database
      .prepare("INSERT INTO account_tokens (token_hash, user_id, purpose, created_at, created_by, expires_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(await tokenHash(token), userId, purpose, now, createdBy, now + TOKEN_LIFETIME_MS[purpose]),
  ]);
  return token;
}

/** Compte associé à un lien encore valide (non utilisé, non expiré), sans le consommer. */
export async function findValidToken(token: string): Promise<{ user: AdminUser; purpose: TokenPurpose; hash: string } | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const hash = await tokenHash(token);
  const row = await (await db())
    .prepare(
      "SELECT u.*, t.purpose AS purpose FROM account_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ? AND t.used_at IS NULL AND t.expires_at > ? AND u.active = 1",
    )
    .bind(hash, Date.now())
    .first<UserRow & { purpose: TokenPurpose }>();
  return row ? { user: toUser(row), purpose: row.purpose, hash } : null;
}

/** Marque le lien comme utilisé ; renvoie false s'il l'était déjà (double envoi). */
export async function consumeToken(hash: string): Promise<boolean> {
  const result = await (await db())
    .prepare("UPDATE account_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL")
    .bind(Date.now(), hash)
    .run();
  return (result.meta.changes ?? 0) > 0;
}
