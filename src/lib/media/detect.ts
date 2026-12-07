/**
 * Contrôle des fichiers téléversés (module pur) : le type est reconnu à partir des
 * premiers octets du fichier, pas seulement de son nom ou du type annoncé par le navigateur.
 */

export const IMAGE_MAX_BYTES = 10 * 1024 * 1024; // 10 Mo
export const AUDIO_MAX_BYTES = 500 * 1024 * 1024; // 500 Mo
/** Taille d'un morceau d'envoi audio (R2 exige au moins 5 Mo pour chaque partie non finale). */
export const AUDIO_PART_BYTES = 10 * 1024 * 1024;

export type ImageType = { mime: "image/jpeg" | "image/png" | "image/webp"; ext: "jpg" | "png" | "webp" };
export type AudioType = {
  mime: "audio/mpeg" | "audio/mp4" | "audio/ogg" | "audio/wav" | "audio/aac" | "audio/flac";
  ext: "mp3" | "m4a" | "ogg" | "wav" | "aac" | "flac";
};

const ascii = (b: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...b.subarray(start, start + length));

export function detectImage(b: Uint8Array): ImageType | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b.length >= 8 && b[0] === 0x89 && ascii(b, 1, 3) === "PNG" && b[4] === 0x0d && b[5] === 0x0a)
    return { mime: "image/png", ext: "png" };
  if (b.length >= 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

/** Dimensions réelles d'une image (JPEG, PNG, WebP), lues dans l'en-tête du fichier. */
export function imageDimensions(b: Uint8Array): { width: number; height: number } | null {
  const type = detectImage(b);
  if (!type) return null;
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (type.ext === "png") {
    if (b.length < 24) return null;
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (type.ext === "webp") {
    const chunk = ascii(b, 12, 4);
    if (chunk === "VP8 " && b.length >= 30)
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    if (chunk === "VP8L" && b.length >= 25) {
      const bits = view.getUint32(21, true);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === "VP8X" && b.length >= 30) {
      const w = b[24] | (b[25] << 8) | (b[26] << 16);
      const h = b[27] | (b[28] << 8) | (b[29] << 16);
      return { width: w + 1, height: h + 1 };
    }
    return null;
  }
  // JPEG : parcours des segments jusqu'au marqueur SOFn.
  let offset = 2;
  while (offset + 9 < b.length) {
    if (b[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = b[offset + 1];
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = view.getUint16(offset + 2);
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) return { height: view.getUint16(offset + 5), width: view.getUint16(offset + 7) };
    if (length < 2) return null;
    offset += 2 + length;
  }
  return null;
}

export function detectAudio(b: Uint8Array): AudioType | null {
  if (b.length < 12) return null;
  if (ascii(b, 0, 3) === "ID3") return { mime: "audio/mpeg", ext: "mp3" };
  if (ascii(b, 4, 4) === "ftyp") return { mime: "audio/mp4", ext: "m4a" };
  if (ascii(b, 0, 4) === "OggS") return { mime: "audio/ogg", ext: "ogg" };
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WAVE") return { mime: "audio/wav", ext: "wav" };
  if (ascii(b, 0, 4) === "fLaC") return { mime: "audio/flac", ext: "flac" };
  if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) return { mime: "audio/aac", ext: "aac" }; // ADTS
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return { mime: "audio/mpeg", ext: "mp3" }; // trame MPEG
  return null;
}

/** Formats acceptés, pour les messages d'erreur. */
export const AUDIO_FORMATS_LABEL = "MP3, M4A, AAC, OGG, WAV ou FLAC";
export const IMAGE_FORMATS_LABEL = "JPEG, PNG ou WebP";

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}
