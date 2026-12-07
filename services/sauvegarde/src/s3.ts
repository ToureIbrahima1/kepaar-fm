/**
 * Client S3 minimal (signature AWS Signature Version 4) pour l'API compatible S3 de
 * Backblaze B2. Uniquement Web Crypto et fetch : fonctionne dans un Worker Cloudflare
 * et dans Node.js (tests). La signature est vérifiée contre les exemples officiels AWS
 * (tests/unit/sauvegarde-s3.test.ts) ; elle n'a PAS encore été essayée sur un vrai B2.
 */

export type S3Config = {
  /** Ex. https://s3.eu-central-003.backblazeb2.com (adresse du compartiment, sans nom). */
  endpoint: string;
  /** Région S3 de B2 (ex. eu-central-003), visible dans l'adresse ci-dessus. */
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
};

const enc = new TextEncoder();
export const hex = (buf: ArrayBuffer | Uint8Array) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
export const hexToBase64 = (h: string) => btoa(String.fromCharCode(...(h.match(/../g) ?? []).map((x) => parseInt(x, 16))));
export const base64ToHex = (b: string) => hex(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));

export async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === "string" ? enc.encode(data) : data;
  return hex(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
}

async function hmac(key: ArrayBuffer | Uint8Array, data: string): Promise<ArrayBuffer> {
  const k = await crypto.subtle.importKey("raw", key as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(data));
}

/** Encodage RFC 3986 exigé par SigV4 (le « / » est conservé dans le chemin). */
const encodeRfc3986 = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const canonicalPath = (pathname: string) => pathname.split("/").map((seg) => encodeRfc3986(decodeURIComponent(seg))).join("/");
const canonicalQuery = (params: URLSearchParams) =>
  [...params.entries()]
    .map(([k, v]) => [encodeRfc3986(k), encodeRfc3986(v)])
    .sort(([a, x], [b, y]) => (a < b ? -1 : a > b ? 1 : x < y ? -1 : x > y ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

export const UNSIGNED_PAYLOAD = "UNSIGNED-PAYLOAD";

/**
 * Calcule l'en-tête `Authorization` SigV4. `headers` doit contenir `x-amz-date` et
 * `x-amz-content-sha256` ; tous les en-têtes fournis sont signés (plus `host`).
 */
export async function signV4(input: {
  method: string;
  url: string;
  headers: Record<string, string>;
  region: string;
  service?: string;
  accessKeyId: string;
  secretAccessKey: string;
}): Promise<{ authorization: string; signature: string; canonicalRequest: string }> {
  const url = new URL(input.url);
  const service = input.service ?? "s3";
  const amzDate = input.headers["x-amz-date"];
  const payloadHash = input.headers["x-amz-content-sha256"];
  if (!amzDate || !payloadHash) throw new Error("x-amz-date et x-amz-content-sha256 sont obligatoires");
  const date = amzDate.slice(0, 8);

  const all: Record<string, string> = { host: url.host };
  for (const [k, v] of Object.entries(input.headers)) all[k.toLowerCase()] = v.trim().replace(/\s+/g, " ");
  const names = Object.keys(all).sort();
  const canonicalHeaders = names.map((n) => `${n}:${all[n]}\n`).join("");
  const signedHeaders = names.join(";");
  const canonicalRequest = [input.method, canonicalPath(url.pathname), canonicalQuery(url.searchParams), canonicalHeaders, signedHeaders, payloadHash].join("\n");

  const scope = `${date}/${input.region}/${service}/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, await sha256Hex(canonicalRequest)].join("\n");
  let key: ArrayBuffer = await hmac(enc.encode(`AWS4${input.secretAccessKey}`), date);
  for (const part of [input.region, service, "aws4_request"]) key = await hmac(key, part);
  const signature = hex(await hmac(key, stringToSign));
  return {
    authorization: `AWS4-HMAC-SHA256 Credential=${input.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    signature,
    canonicalRequest,
  };
}

const amzNow = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export class S3Error extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function s3Client(config: S3Config, fetcher: typeof fetch = fetch) {
  const objectUrl = (bucket: string, key: string) =>
    `${config.endpoint.replace(/\/$/, "")}/${encodeRfc3986(bucket)}/${key.split("/").map(encodeRfc3986).join("/")}`;

  async function send(method: string, url: string, headers: Record<string, string>, body?: BodyInit | null, payloadHash?: string) {
    payloadHash ??= await sha256Hex("");
    const h = { ...headers, "x-amz-date": amzNow(), "x-amz-content-sha256": payloadHash };
    const { authorization } = await signV4({ method, url, headers: h, region: config.region, accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey });
    return fetcher(url, { method, headers: { ...h, authorization }, body: body ?? undefined });
  }

  return {
    /**
     * Dépôt d'un objet. L'empreinte SHA-256 (connue d'avance) est transmise dans
     * `x-amz-checksum-sha256` : le stockage refuse l'objet si les octets reçus diffèrent.
     */
    async put(bucket: string, key: string, body: ReadableStream | Uint8Array, opts: { length: number; sha256: string; contentType?: string; metadata?: Record<string, string> }) {
      const headers: Record<string, string> = {
        "content-length": String(opts.length),
        "content-type": opts.contentType ?? "application/octet-stream",
        "x-amz-checksum-sha256": hexToBase64(opts.sha256),
        "x-amz-meta-sha256": opts.sha256,
      };
      for (const [k, v] of Object.entries(opts.metadata ?? {})) headers[`x-amz-meta-${k}`] = encodeURIComponent(v);
      const payload = body instanceof Uint8Array ? opts.sha256 : UNSIGNED_PAYLOAD;
      const res = await send("PUT", objectUrl(bucket, key), headers, body as BodyInit, payload);
      if (!res.ok) throw new S3Error(`Dépôt refusé (${res.status}) : ${(await res.text()).slice(0, 200)}`, res.status);
      return { versionId: res.headers.get("x-amz-version-id") };
    },
    /** Métadonnées d'un objet (null s'il n'existe pas). */
    async head(bucket: string, key: string) {
      const res = await send("HEAD", objectUrl(bucket, key), { "x-amz-checksum-mode": "ENABLED" });
      if (res.status === 404) return null;
      if (!res.ok) throw new S3Error(`Lecture des métadonnées refusée (${res.status})`, res.status);
      const checksum = res.headers.get("x-amz-checksum-sha256");
      return {
        size: Number(res.headers.get("content-length") ?? -1),
        sha256: res.headers.get("x-amz-meta-sha256") ?? (checksum ? base64ToHex(checksum) : null),
        versionId: res.headers.get("x-amz-version-id"),
      };
    },
    /** Lecture complète (flux), pour les contrôles d'intégrité et la restauration. */
    async get(bucket: string, key: string) {
      const res = await send("GET", objectUrl(bucket, key), {});
      if (res.status === 404) return null;
      if (!res.ok || !res.body) throw new S3Error(`Lecture refusée (${res.status})`, res.status);
      return res.body;
    },
  };
}

export type S3Client = ReturnType<typeof s3Client>;
