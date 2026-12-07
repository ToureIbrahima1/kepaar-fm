import type { S3Client } from "./s3.ts";

/**
 * Copie des fichiers R2 (affiches, photos, audio) vers B2, vérifiée par empreinte SHA-256.
 *
 * Principe (validé par l'essai kepaar-essai-sauvegarde, tests A, B, D, E) :
 * 1. empreinte calculée en lisant le fichier R2 (en flux, sans tout charger en mémoire) ;
 * 2. dépôt dans B2 avec cette empreinte (`x-amz-checksum-sha256`) : B2 refuse toute
 *    copie altérée en route ;
 * 3. relecture des métadonnées B2 et comparaison ; état enregistré dans la table `media` ;
 * 4. rapprochement quotidien : tout fichier non vérifié est recopié, et une partie des
 *    copies est relue entièrement chaque jour (toutes en 30 jours) pour détecter une
 *    corruption silencieuse.
 */

export type MediaRow = { key: string; size: number; content_type: string; sha256: string | null; backup_state: string; verified_at: string | null };

export type CopieEnv = {
  db: D1Database;
  media: R2Bucket;
  s3: S3Client;
  bucket: string;
  maintenant?: () => Date;
};

/** Empreinte SHA-256 d'un flux (DigestStream dans un Worker ; lecture complète ailleurs). */
export async function sha256Flux(flux: ReadableStream<Uint8Array>): Promise<string> {
  const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const DS = (crypto as unknown as { DigestStream?: new (algo: string) => WritableStream<Uint8Array> & { digest: Promise<ArrayBuffer> } }).DigestStream;
  if (DS) {
    const d = new DS("SHA-256");
    await flux.pipeTo(d);
    return toHex(await d.digest);
  }
  const morceaux: Uint8Array[] = [];
  for await (const m of flux as unknown as AsyncIterable<Uint8Array>) morceaux.push(m);
  const tout = new Uint8Array(morceaux.reduce((n, m) => n + m.length, 0));
  let o = 0;
  for (const m of morceaux) {
    tout.set(m, o);
    o += m.length;
  }
  return toHex(await crypto.subtle.digest("SHA-256", tout));
}

const iso = (env: CopieEnv) => (env.maintenant?.() ?? new Date()).toISOString();

async function noter(env: CopieEnv, key: string, champs: Record<string, unknown>) {
  const noms = Object.keys(champs);
  await env.db
    .prepare(`UPDATE media SET ${noms.map((n) => `${n} = ?`).join(", ")} WHERE key = ?`)
    .bind(...noms.map((n) => champs[n]), key)
    .run();
}

export type ResultatCopie = "copie" | "deja_a_jour" | "absent_base" | "absent_r2";

/** Copie (ou recopie) un fichier et vérifie la copie. Lève une erreur en cas d'échec. */
export async function copierFichier(env: CopieEnv, key: string): Promise<ResultatCopie> {
  const ligne = await env.db.prepare("SELECT key, size, content_type, sha256, backup_state, verified_at FROM media WHERE key = ?").bind(key).first<MediaRow>();
  if (!ligne) return "absent_base"; // fichier supprimé du site entre-temps : rien à copier

  const premier = await env.media.get(key);
  if (!premier) return "absent_r2";
  const sha = await sha256Flux(premier.body);
  if (ligne.sha256 && ligne.sha256 !== sha) {
    // Le fichier R2 ne correspond plus à l'empreinte connue : on ne remplace PAS la bonne copie.
    throw new Error(`Empreinte R2 différente de l'empreinte enregistrée (${ligne.sha256.slice(0, 12)}… / ${sha.slice(0, 12)}…)`);
  }

  const existant = await env.s3.head(env.bucket, key);
  if (existant && existant.sha256 === sha && existant.size === premier.size) {
    await noter(env, key, { sha256: sha, backup_state: "verifie", backup_error: null, backed_up_at: iso(env), b2_sha256: existant.sha256 });
    return "deja_a_jour";
  }

  const second = await env.media.get(key);
  if (!second) return "absent_r2";
  await env.s3.put(env.bucket, key, second.body, { length: second.size, sha256: sha, contentType: ligne.content_type });
  const verif = await env.s3.head(env.bucket, key);
  if (!verif || verif.sha256 !== sha || verif.size !== second.size) throw new Error("La copie relue dans B2 ne correspond pas à l'original");
  await noter(env, key, { sha256: sha, backup_state: "verifie", backup_error: null, backed_up_at: iso(env), b2_sha256: verif.sha256, verified_at: iso(env) });
  return "copie";
}

export async function noterEchec(env: CopieEnv, key: string, erreur: unknown) {
  await env.db
    .prepare("UPDATE media SET backup_state = 'echec', backup_attempts = backup_attempts + 1, backup_error = ? WHERE key = ?")
    .bind(String((erreur as Error)?.message ?? erreur).slice(0, 300), key)
    .run();
}

export type Bilan = { fichiers: number; aCopier: string[]; verifies: number; corrompus: string[]; absentsR2: string[]; absentsB2: string[] };

/**
 * Rapprochement quotidien : liste les fichiers à (re)copier et relit entièrement une
 * partie des copies B2 (les plus anciennement vérifiées, 1/30 du total au minimum).
 */
export async function rapprocher(env: CopieEnv): Promise<Bilan> {
  const { results } = await env.db.prepare("SELECT key, size, content_type, sha256, backup_state, verified_at FROM media ORDER BY verified_at IS NOT NULL, verified_at").all<MediaRow>();
  const bilan: Bilan = { fichiers: results.length, aCopier: [], verifies: 0, corrompus: [], absentsR2: [], absentsB2: [] };
  const aRelire = Math.max(1, Math.ceil(results.length / 30));

  for (const ligne of results) {
    if (!(await env.media.head(ligne.key))) bilan.absentsR2.push(ligne.key);
    if (ligne.backup_state !== "verifie" || !ligne.sha256) {
      bilan.aCopier.push(ligne.key);
      continue;
    }
    if (bilan.verifies + bilan.corrompus.length + bilan.absentsB2.length >= aRelire) continue;
    const flux = await env.s3.get(env.bucket, ligne.key);
    if (!flux) {
      bilan.absentsB2.push(ligne.key);
    } else if ((await sha256Flux(flux)) !== ligne.sha256) {
      bilan.corrompus.push(ligne.key);
    } else {
      bilan.verifies += 1;
      await noter(env, ligne.key, { verified_at: iso(env) });
      continue;
    }
    await noter(env, ligne.key, { backup_state: "a_sauvegarder" });
    bilan.aCopier.push(ligne.key);
  }
  return bilan;
}
