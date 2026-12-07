import { db } from "@/lib/cloudflare";

/**
 * Journal des opérations : qui a fait quoi, et quand. Chaque modification, connexion,
 * échec de connexion et refus d'autorisation y est inscrit. Le journal n'est jamais
 * modifié depuis l'administration (lecture seule, réservée aux administrateurs et éditeurs).
 */

export type AuditOutcome = "ok" | "refuse" | "echec";

export type AuditInput = {
  user?: { id: string; displayName: string; email: string } | null;
  /** Ex. « emission.publier », « connexion », « compte.creer ». */
  action: string;
  entityType?: string;
  entityId?: string;
  summary?: string;
  outcome?: AuditOutcome;
};

export type AuditEntry = {
  id: number;
  at: string;
  userId: string | null;
  userLabel: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  summary: string | null;
  outcome: AuditOutcome;
};

export async function audit(input: AuditInput): Promise<void> {
  const label = input.user ? `${input.user.displayName} <${input.user.email}>` : null;
  await (await db())
    .prepare(
      "INSERT INTO audit_log (at, user_id, user_label, action, entity_type, entity_id, summary, outcome) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      new Date().toISOString(),
      input.user?.id ?? null,
      label,
      input.action,
      input.entityType ?? null,
      input.entityId ?? null,
      input.summary?.slice(0, 500) ?? null,
      input.outcome ?? "ok",
    )
    .run();
}

type Row = {
  id: number;
  at: string;
  user_id: string | null;
  user_label: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string | null;
  outcome: AuditOutcome;
};

const toEntry = (r: Row): AuditEntry => ({
  id: r.id,
  at: r.at,
  userId: r.user_id,
  userLabel: r.user_label,
  action: r.action,
  entityType: r.entity_type,
  entityId: r.entity_id,
  summary: r.summary,
  outcome: r.outcome,
});

export async function listAudit({ limit = 50, before }: { limit?: number; before?: number } = {}): Promise<AuditEntry[]> {
  const { results } = await (await db())
    .prepare(`SELECT * FROM audit_log ${before ? "WHERE id < ?" : ""} ORDER BY id DESC LIMIT ?`)
    .bind(...(before ? [before, limit] : [limit]))
    .all<Row>();
  return results.map(toEntry);
}

/** Dernières modifications de contenu réussies (tableau de bord). */
export async function recentContentChanges(limit = 8): Promise<AuditEntry[]> {
  const { results } = await (await db())
    .prepare(
      "SELECT * FROM audit_log WHERE outcome = 'ok' AND entity_type IN ('emission', 'intervenant', 'enregistrement', 'textes', 'contact', 'soutien') ORDER BY id DESC LIMIT ?",
    )
    .bind(limit)
    .all<Row>();
  return results.map(toEntry);
}
