import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Accès aux services Cloudflare : base D1 (`DB`) et stockage R2 (`MEDIA`).
 * En développement, `next dev` fournit des équivalents locaux (dossier `.wrangler/`,
 * ignoré par Git) grâce à `initOpenNextCloudflareForDev()` dans `next.config.ts`.
 */
export async function cfEnv(): Promise<CloudflareEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as CloudflareEnv;
}

export async function db(): Promise<D1Database> {
  return (await cfEnv()).DB;
}

export async function mediaBucket(): Promise<R2Bucket> {
  return (await cfEnv()).MEDIA;
}
