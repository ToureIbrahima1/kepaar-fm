import { chiffrer } from "./chiffrement.ts";
import { exporterBase } from "./export-base.ts";
import { copierFichier, noterEchec, rapprocher, type CopieEnv } from "./medias.ts";
import { s3Client, sha256Hex } from "./s3.ts";

/**
 * Service de sauvegarde de Kepaar FM (Worker Cloudflare SÉPARÉ du site).
 *
 * - Chaque nuit (« 0 2 * * * ») : export complet de la base D1, chiffré avec la clé
 *   publique de la radio, déposé dans le compartiment B2 « base ».
 * - Chaque nuit (« 30 2 * * * ») : rapprochement des fichiers R2 ↔ B2 ; les fichiers à
 *   copier sont envoyés dans la file d'attente, copiés un par un et vérifiés.
 * - État écrit dans `backup_status` (affiché dans /admin/sauvegardes) ; anomalies
 *   inscrites au journal des opérations (`audit_log`, résultat « echec »).
 *
 * Seul ce Worker détient la clé B2 (écriture, sans droit de suppression). Le site n'en
 * a aucune. NON DÉPLOYÉ : voir docs/SAUVEGARDES.md.
 */

export type Env = {
  DB: D1Database;
  MEDIA: R2Bucket;
  FILE_SAUVEGARDE: Queue<{ key: string; origine: string }>;
  B2_ENDPOINT: string;
  B2_REGION: string;
  B2_COMPARTIMENT_BASE: string;
  B2_COMPARTIMENT_MEDIAS: string;
  CLE_PUBLIQUE_SAUVEGARDE: string;
  // Secrets (wrangler secret put) :
  B2_ID_CLE: string;
  B2_CLE_APPLICATION: string;
};

const CRON_BASE = "0 2 * * *";

function copieEnv(env: Env): CopieEnv {
  return {
    db: env.DB,
    media: env.MEDIA,
    bucket: env.B2_COMPARTIMENT_MEDIAS,
    s3: s3Client({ endpoint: env.B2_ENDPOINT, region: env.B2_REGION, accessKeyId: env.B2_ID_CLE, secretAccessKey: env.B2_CLE_APPLICATION }),
  };
}

async function etat(env: Env, target: "base" | "medias", ok: boolean, details: unknown, erreur?: string) {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO backup_status (target, last_success_at, last_attempt_at, last_error, details) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (target) DO UPDATE SET last_success_at = COALESCE(excluded.last_success_at, backup_status.last_success_at),
       last_attempt_at = excluded.last_attempt_at, last_error = excluded.last_error, details = excluded.details`,
  )
    .bind(target, ok ? now : null, now, erreur ?? null, JSON.stringify(details))
    .run();
}

async function alerte(env: Env, message: string, cle?: string) {
  console.error(`ALERTE SAUVEGARDE : ${message}${cle ? ` — ${cle}` : ""}`);
  await env.DB.prepare(
    "INSERT INTO audit_log (at, user_id, user_label, action, entity_type, entity_id, summary, outcome) VALUES (?, NULL, 'Service de sauvegarde', 'sauvegarde.alerte', 'sauvegarde', ?, ?, 'echec')",
  )
    .bind(new Date().toISOString(), cle ?? null, message.slice(0, 300))
    .run();
}

export async function sauvegarderBase(env: Env) {
  try {
    const exportJson = new TextEncoder().encode(JSON.stringify(await exporterBase(env.DB)));
    const fichier = await chiffrer(exportJson, env.CLE_PUBLIQUE_SAUVEGARDE);
    const date = new Date().toISOString();
    const cle = `base/${date.slice(0, 7)}/kepaar-fm-base-${date.replace(/[:.]/g, "-")}.kfm`;
    const sha = await sha256Hex(fichier);
    const s3 = copieEnv(env).s3;
    await s3.put(env.B2_COMPARTIMENT_BASE, cle, fichier, { length: fichier.length, sha256: sha, contentType: "application/octet-stream" });
    const verif = await s3.head(env.B2_COMPARTIMENT_BASE, cle);
    if (!verif || verif.sha256 !== sha) throw new Error("Export déposé mais la copie relue dans B2 ne correspond pas");
    await etat(env, "base", true, { fichier: cle, taille: fichier.length, sha256: sha });
  } catch (e) {
    const message = `Sauvegarde de la base impossible : ${String((e as Error)?.message ?? e).slice(0, 200)}`;
    await etat(env, "base", false, null, message);
    await alerte(env, message);
  }
}

export async function rapprochementMedias(env: Env) {
  try {
    const bilan = await rapprocher(copieEnv(env));
    for (const k of bilan.absentsR2) await alerte(env, "Fichier absent du stockage du site (R2) : à restaurer depuis B2", k);
    for (const k of bilan.corrompus) await alerte(env, "Copie B2 altérée : nouvelle copie lancée", k);
    for (const k of bilan.absentsB2) await alerte(env, "Copie B2 manquante : nouvelle copie lancée", k);
    for (const key of bilan.aCopier) await env.FILE_SAUVEGARDE.send({ key, origine: "rapprochement" });
    const enRetard = await env.DB.prepare("SELECT COUNT(*) AS n FROM media WHERE backup_state = 'echec'").first<{ n: number }>();
    const ok = bilan.absentsR2.length === 0 && (enRetard?.n ?? 0) === 0;
    await etat(env, "medias", ok, { ...bilan, enEchec: enRetard?.n ?? 0 }, ok ? undefined : "Des fichiers ne sont pas sauvegardés (voir le journal).");
  } catch (e) {
    const message = `Rapprochement des fichiers impossible : ${String((e as Error)?.message ?? e).slice(0, 200)}`;
    await etat(env, "medias", false, null, message);
    await alerte(env, message);
  }
}

export default {
  async fetch() {
    return new Response("Service de sauvegarde Kepaar FM : aucune page.", { status: 404 });
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(controller.cron === CRON_BASE ? sauvegarderBase(env) : rapprochementMedias(env));
  },

  async queue(lot: MessageBatch<{ key: string; origine: string }>, env: Env) {
    const ce = copieEnv(env);
    for (const message of lot.messages) {
      try {
        const r = await copierFichier(ce, message.body.key);
        if (r === "absent_r2") await alerte(env, "Fichier à sauvegarder absent de R2", message.body.key);
        message.ack();
      } catch (e) {
        await noterEchec(ce, message.body.key, e);
        if (message.attempts >= 4) {
          await alerte(env, `Copie impossible après ${message.attempts} tentatives : ${String((e as Error)?.message ?? e).slice(0, 150)}`, message.body.key);
          message.ack(); // le rapprochement du lendemain réessaiera
        } else {
          message.retry({ delaySeconds: 60 * message.attempts });
        }
      }
    }
  },
} satisfies ExportedHandler<Env, { key: string; origine: string }>;
