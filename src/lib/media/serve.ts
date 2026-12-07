import { mediaBucket } from "@/lib/cloudflare";

/**
 * Envoi d'un fichier R2 tel quel (sans recompression), avec requêtes partielles (Range)
 * pour l'avance rapide dans l'audio. L'AUTORISATION est faite avant, par l'appelant.
 */

const MAX_CHUNK = 4 * 1024 * 1024; // réponse partielle limitée à 4 Mo

export function parseRange(header: string | null, size: number): { offset: number; length: number } | "invalid" | null {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return "invalid";
  let start: number;
  let end: number;
  if (m[1] === "") {
    const suffix = Number(m[2]);
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || end < start) return "invalid";
  end = Math.min(end, start + MAX_CHUNK - 1);
  return { offset: start, length: end - start + 1 };
}

export const notFoundResponse = (extra?: HeadersInit) =>
  new Response("Introuvable", { status: 404, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8", ...extra } });

export async function serveMedia(
  request: Request,
  key: string,
  options: { withBody: boolean; cacheControl: string; extraHeaders?: Record<string, string> },
): Promise<Response> {
  const bucket = await mediaBucket();
  const head = await bucket.head(key);
  if (!head) return notFoundResponse(options.extraHeaders);

  const headers = new Headers({
    "Content-Type": head.httpMetadata?.contentType ?? "application/octet-stream",
    "Accept-Ranges": "bytes",
    ETag: head.httpEtag,
    "Cache-Control": options.cacheControl,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    ...options.extraHeaders,
  });
  if (request.headers.get("If-None-Match") === head.httpEtag) return new Response(null, { status: 304, headers });

  const range = parseRange(request.headers.get("Range"), head.size);
  if (range === "invalid") {
    headers.set("Content-Range", `bytes */${head.size}`);
    return new Response(null, { status: 416, headers });
  }
  if (range) {
    headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${head.size}`);
    headers.set("Content-Length", String(range.length));
    if (!options.withBody) return new Response(null, { status: 206, headers });
    const object = await bucket.get(key, { range });
    return new Response(object?.body ?? null, { status: 206, headers });
  }
  headers.set("Content-Length", String(head.size));
  if (!options.withBody) return new Response(null, { status: 200, headers });
  const object = await bucket.get(key);
  return new Response(object?.body ?? null, { status: 200, headers });
}
