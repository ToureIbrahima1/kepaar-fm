/**
 * Chiffrement des exports de la base (format « kfm-sauvegarde-v1 »).
 *
 * - Une clé AES-256-GCM aléatoire chiffre les données (intégrité vérifiée au déchiffrement).
 * - Cette clé est elle-même chiffrée avec la clé PUBLIQUE RSA-OAEP (SHA-256) de la radio.
 * - Cloudflare ne détient que la clé publique : il peut chiffrer, jamais déchiffrer.
 *   La clé privée reste hors ligne, protégée par une phrase secrète (voir
 *   docs/SAUVEGARDES.md) ; elle seule permet la restauration.
 *
 * Fichier produit : [4 octets : taille de l'en-tête][en-tête JSON][données chiffrées + étiquette GCM (16 octets)].
 * Le chiffrement n'utilise que Web Crypto (Worker et Node) ; le déchiffrement, réservé à la
 * restauration hors ligne, est dans scripts/sauvegarde.mjs.
 */

export const FORMAT = "kfm-sauvegarde-v1";

export type EnteteSauvegarde = {
  format: typeof FORMAT;
  algorithme: "RSA-OAEP-SHA256+AES-256-GCM";
  enveloppe: string; // clé AES chiffrée (base64)
  iv: string; // base64, 12 octets
  sha256Clair: string; // empreinte des données AVANT chiffrement (contrôle après restauration)
  tailleClaire: number;
  creeLe: string;
};

const b64 = (bytes: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

function pemToDer(pem: string): Uint8Array {
  const body = pem.replace(/-----(BEGIN|END) PUBLIC KEY-----/g, "").replace(/\s+/g, "");
  if (!body) throw new Error("Clé publique de sauvegarde absente ou illisible");
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
}

export async function chiffrer(donnees: Uint8Array, clePubliquePem: string, maintenant = new Date()): Promise<Uint8Array> {
  const clePublique = await crypto.subtle.importKey("spki", pemToDer(clePubliquePem) as BufferSource, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  const cleAes = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aes = await crypto.subtle.importKey("raw", cleAes, "AES-GCM", false, ["encrypt"]);
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, donnees as BufferSource));
  const enveloppe = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, clePublique, cleAes);
  cleAes.fill(0);
  const entete: EnteteSauvegarde = {
    format: FORMAT,
    algorithme: "RSA-OAEP-SHA256+AES-256-GCM",
    enveloppe: b64(enveloppe),
    iv: b64(iv),
    sha256Clair: hex(await crypto.subtle.digest("SHA-256", donnees as BufferSource)),
    tailleClaire: donnees.length,
    creeLe: maintenant.toISOString(),
  };
  const enteteOctets = new TextEncoder().encode(JSON.stringify(entete));
  const sortie = new Uint8Array(4 + enteteOctets.length + chiffre.length);
  new DataView(sortie.buffer).setUint32(0, enteteOctets.length);
  sortie.set(enteteOctets, 4);
  sortie.set(chiffre, 4 + enteteOctets.length);
  return sortie;
}

/** Lit l'en-tête (sans déchiffrer) : utile pour vérifier un fichier de sauvegarde. */
export function lireEntete(fichier: Uint8Array): { entete: EnteteSauvegarde; chiffre: Uint8Array } {
  if (fichier.length < 4) throw new Error("Fichier de sauvegarde tronqué");
  const n = new DataView(fichier.buffer, fichier.byteOffset).getUint32(0);
  if (n <= 0 || n > 65536 || 4 + n > fichier.length) throw new Error("En-tête de sauvegarde invalide");
  const entete = JSON.parse(new TextDecoder().decode(fichier.subarray(4, 4 + n))) as EnteteSauvegarde;
  if (entete.format !== FORMAT) throw new Error(`Format inconnu : ${String(entete.format)}`);
  return { entete, chiffre: fichier.subarray(4 + n) };
}
