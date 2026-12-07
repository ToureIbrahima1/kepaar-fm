import { mediaBucket } from "@/lib/cloudflare";
import { audit } from "@/lib/admin/audit";
import { currentUser } from "@/lib/admin/auth";
import { can } from "@/lib/admin/permissions";
import {
  AUDIO_FORMATS_LABEL,
  AUDIO_MAX_BYTES,
  AUDIO_PART_BYTES,
  IMAGE_FORMATS_LABEL,
  IMAGE_MAX_BYTES,
  detectAudio,
  detectImage,
  formatBytes,
  imageDimensions,
} from "@/lib/media/detect";
import { fromBase64Url } from "@/lib/admin/password";
import { keyToSrc, registerMedia } from "@/lib/media/store";

/**
 * Téléversement des fichiers de l'administration.
 *
 * - Image (affiche, photo) : un seul envoi, 10 Mo au maximum.
 * - Audio : envoi en morceaux de 10 Mo (reprise possible d'un morceau en cas d'erreur
 *   réseau), 500 Mo au maximum, assemblés dans R2.
 * Le type est vérifié sur le contenu réel du fichier. Le fichier est stocké tel quel.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => json({ error }, status);
const AUDIO_KEY = /^audio\/[0-9a-f-]{36}\.(mp3|m4a|aac|ogg|wav|flac)$/;

export async function POST(request: Request) {
  // Protection contre les envois depuis un autre site (en plus du cookie SameSite=Strict).
  const origin = request.headers.get("Origin");
  if (!origin || origin !== new URL(request.url).origin) return fail("Requête refusée.", 403);
  const user = await currentUser();
  if (!user) return fail("Votre session a expiré : reconnectez-vous.", 401);

  const op = new URL(request.url).searchParams.get("op");
  const bucket = await mediaBucket();

  if (op === "image") {
    if (!can(user.role, "emission", "brouillon") && !can(user.role, "intervenant", "brouillon")) {
      await audit({ user, action: "fichier.image", entityType: "media", summary: "Téléversement d’image refusé", outcome: "refuse" });
      return fail("Vous n’avez pas les droits nécessaires.", 403);
    }
    const declared = Number(request.headers.get("Content-Length") ?? 0);
    if (declared > IMAGE_MAX_BYTES) return fail(`Image trop lourde (${formatBytes(declared)}) : 10 Mo au maximum.`, 413);
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length === 0) return fail("Le fichier est vide.");
    if (bytes.length > IMAGE_MAX_BYTES) return fail(`Image trop lourde (${formatBytes(bytes.length)}) : 10 Mo au maximum.`, 413);
    const type = detectImage(bytes);
    if (!type) return fail(`Format d’image non reconnu. Formats acceptés : ${IMAGE_FORMATS_LABEL}.`, 415);
    const size = imageDimensions(bytes);
    const key = `images/${crypto.randomUUID()}.${type.ext}`;
    await bucket.put(key, bytes, { httpMetadata: { contentType: type.mime } });
    const filename = decodeURIComponent(request.headers.get("X-Filename") ?? "image").slice(0, 200);
    await registerMedia({ key, kind: "image", filename, contentType: type.mime, size: bytes.length, width: size?.width, height: size?.height, userId: user.id });
    await audit({ user, action: "fichier.image", entityType: "media", entityId: key, summary: `Image téléversée : ${filename} (${formatBytes(bytes.length)})` });
    return json({ src: keyToSrc(key), width: size?.width ?? null, height: size?.height ?? null, size: bytes.length });
  }

  if (!can(user.role, "enregistrement", "brouillon")) {
    await audit({ user, action: "fichier.audio", entityType: "media", summary: "Téléversement audio refusé", outcome: "refuse" });
    return fail("Vous n’avez pas les droits nécessaires.", 403);
  }

  if (op === "start") {
    const body = (await request.json().catch(() => null)) as { filename?: string; size?: number; head?: string } | null;
    if (!body || typeof body.size !== "number" || typeof body.head !== "string") return fail("Demande invalide.");
    if (body.size <= 0) return fail("Le fichier est vide.");
    if (body.size > AUDIO_MAX_BYTES) return fail(`Fichier trop lourd (${formatBytes(body.size)}) : 500 Mo au maximum.`, 413);
    const type = detectAudio(fromBase64Url(body.head));
    if (!type) return fail(`Format audio non reconnu. Formats acceptés : ${AUDIO_FORMATS_LABEL}.`, 415);
    const key = `audio/${crypto.randomUUID()}.${type.ext}`;
    const upload = await bucket.createMultipartUpload(key, { httpMetadata: { contentType: type.mime } });
    return json({ key, uploadId: upload.uploadId, partSize: AUDIO_PART_BYTES, mime: type.mime });
  }

  const params = new URL(request.url).searchParams;
  if (op === "part") {
    const key = params.get("key") ?? "";
    const uploadId = params.get("uploadId") ?? "";
    const n = Number(params.get("n"));
    if (!AUDIO_KEY.test(key) || !uploadId || !Number.isInteger(n) || n < 1 || n > 10000) return fail("Demande invalide.");
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length === 0 || bytes.length > AUDIO_PART_BYTES) return fail("Morceau de fichier invalide.");
    if (n === 1) {
      // Le début réel du fichier doit correspondre au format annoncé au départ.
      const type = detectAudio(bytes);
      if (!type || !key.endsWith(`.${type.ext}`)) {
        await bucket.resumeMultipartUpload(key, uploadId).abort().catch(() => {});
        return fail(`Format audio non reconnu. Formats acceptés : ${AUDIO_FORMATS_LABEL}.`, 415);
      }
    }
    const part = await bucket.resumeMultipartUpload(key, uploadId).uploadPart(n, bytes);
    return json({ partNumber: part.partNumber, etag: part.etag });
  }

  if (op === "complete" || op === "abort") {
    const body = (await request.json().catch(() => null)) as
      | { key?: string; uploadId?: string; parts?: { partNumber: number; etag: string }[]; filename?: string }
      | null;
    if (!body || !AUDIO_KEY.test(body.key ?? "") || !body.uploadId) return fail("Demande invalide.");
    const upload = bucket.resumeMultipartUpload(body.key!, body.uploadId);
    if (op === "abort") {
      await upload.abort().catch(() => {});
      return json({ ok: true });
    }
    if (!Array.isArray(body.parts) || body.parts.length === 0) return fail("Demande invalide.");
    const object = await upload.complete(body.parts);
    if (object.size > AUDIO_MAX_BYTES) {
      await bucket.delete(body.key!);
      return fail("Fichier trop lourd : 500 Mo au maximum.", 413);
    }
    const filename = String(body.filename ?? "audio").slice(0, 200);
    const contentType = object.httpMetadata?.contentType ?? "audio/mpeg";
    await registerMedia({ key: body.key!, kind: "audio", filename, contentType, size: object.size, userId: user.id });
    await audit({ user, action: "fichier.audio", entityType: "media", entityId: body.key, summary: `Fichier audio importé : ${filename} (${formatBytes(object.size)})` });
    return json({ src: keyToSrc(body.key!), size: object.size, mime: contentType });
  }

  return fail("Demande invalide.");
}
