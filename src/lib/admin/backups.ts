import { db } from "@/lib/cloudflare";

/**
 * État des sauvegardes, tel qu'enregistré par le service de sauvegarde dans la table
 * `backup_status`. Tant que ce service n'est pas configuré et testé, la table est vide
 * et l'administration l'indique clairement : aucune sauvegarde n'est présentée comme active.
 */
export type BackupStatus = { target: string; lastSuccessAt: string | null; lastAttemptAt: string | null; lastError: string | null; details: string | null; stale: boolean };

/** Une sauvegarde quotidienne sans réussite depuis 36 heures est signalée en retard. */
const STALE_MS = 36 * 3600_000;

export async function listBackupStatus(): Promise<BackupStatus[]> {
  const { results } = await (await db())
    .prepare("SELECT * FROM backup_status ORDER BY target")
    .all<{ target: string; last_success_at: string | null; last_attempt_at: string | null; last_error: string | null; details: string | null }>();
  const now = Date.now();
  return results.map((r) => ({
    target: r.target,
    lastSuccessAt: r.last_success_at,
    lastAttemptAt: r.last_attempt_at,
    lastError: r.last_error,
    details: r.details,
    stale: !r.last_success_at || now - Date.parse(r.last_success_at) > STALE_MS,
  }));
}

export const BACKUP_TARGET_LABELS: Record<string, string> = {
  base: "Base de données (contenus, comptes, journal)",
  medias: "Fichiers (affiches, photos, audio)",
};
