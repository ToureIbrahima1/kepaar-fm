/**
 * Lecture et validation des formulaires de l'administration (module pur, testé tel quel).
 * Chaque fonction renvoie soit les données propres, soit des messages d'erreur en
 * français, champ par champ. Rien n'est inventé : un champ vide reste absent.
 */

import type { AudioAsset, EmissionParticipant, ImageAsset } from "../domain/types.ts";
import type { SiteTexts } from "../domain/site-texts.ts";
import type { ContactSettings } from "../domain/contact.ts";
import type { SupportSettings, DonationNumber } from "../domain/donations.ts";
import { FACEBOOK_HOSTS, TELEGRAM_HOSTS, internationalDigits, isEmail, isHttpsUrlOn } from "../domain/contact.ts";

export type FieldErrors = Record<string, string>;
export type Parsed<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors };

/** Formes stockées (voir `src/lib/data/entities.ts`), recopiées ici pour garder ce module pur. */
export type EmissionInput = {
  title: string;
  description?: string;
  schedule?: string;
  cover?: ImageAsset;
  participants: EmissionParticipant[];
  sortOrder?: number;
};
export type IntervenantInput = { title?: string; name: string; bio?: string; photo?: ImageAsset };
export type RecordingInput = {
  title: string;
  description?: string;
  broadcastDate: string;
  emissionId: string;
  participantIds: string[];
  topics?: string[];
  audio?: AudioAsset;
};

/** Adresse d'un fichier téléversé (R2) ou d'une image d'origine livrée avec le site. */
export const MEDIA_SRC = /^\/media\/(images|audio)\/[0-9a-f-]{36}\.(jpg|png|webp|mp3|m4a|aac|ogg|wav|flac)$/;
export const STATIC_IMAGE_SRC = /^\/images\/[a-z0-9/_-]+\.(jpg|png|webp)$/;

const text = (fd: FormData, name: string) => {
  const v = fd.get(name);
  return typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : "";
};
const optional = (v: string) => (v ? v : undefined);

function checkLength(errors: FieldErrors, field: string, value: string, max: number, label: string) {
  if (value.length > max) errors[field] = `${label} : ${max} caractères au maximum (actuellement ${value.length}).`;
}

function parseImage(fd: FormData, prefix: string, errors: FieldErrors): ImageAsset | undefined {
  const src = text(fd, `${prefix}Src`);
  if (!src) return undefined;
  if (!MEDIA_SRC.test(src) && !STATIC_IMAGE_SRC.test(src)) {
    errors[prefix] = "Image invalide : téléversez-la de nouveau.";
    return undefined;
  }
  const width = Number(text(fd, `${prefix}Width`));
  const height = Number(text(fd, `${prefix}Height`));
  const alt = text(fd, `${prefix}Alt`);
  checkLength(errors, `${prefix}Alt`, alt, 300, "Description de l’image");
  return {
    src,
    alt,
    ...(Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0 ? { width, height } : {}),
  };
}

export function parseEmission(fd: FormData, knownParticipantIds: Set<string>): Parsed<EmissionInput> {
  const errors: FieldErrors = {};
  const title = text(fd, "title");
  if (!title) errors.title = "Le titre de l’émission est obligatoire.";
  checkLength(errors, "title", title, 120, "Titre");
  const description = text(fd, "description");
  checkLength(errors, "description", description, 3000, "Présentation");
  const schedule = text(fd, "schedule");
  checkLength(errors, "schedule", schedule, 300, "Programmation");
  const cover = parseImage(fd, "cover", errors);
  const sortText = text(fd, "sortOrder");
  const sortOrder = sortText ? Number(sortText) : undefined;
  if (sortOrder !== undefined && (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999))
    errors.sortOrder = "Ordre d’affichage : un nombre entier entre 0 et 9999.";

  const ids = fd.getAll("participantId").map(String);
  const roles = fd.getAll("participantRole").map((r) => String(r).trim());
  const participants: EmissionParticipant[] = [];
  const seen = new Set<string>();
  ids.forEach((participantId, i) => {
    if (!participantId) return;
    const role = roles[i] ?? "";
    if (!knownParticipantIds.has(participantId)) errors.participants = "Un intervenant sélectionné n’existe plus.";
    else if (!role) errors.participants = "Indiquez le rôle de chaque intervenant dans l’émission.";
    else if (role.length > 60) errors.participants = "Rôle : 60 caractères au maximum.";
    const key = `${participantId}\u0000${role}`;
    if (role && !seen.has(key)) {
      seen.add(key);
      participants.push({ participantId, role });
    }
  });

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      title,
      ...(description ? { description } : {}),
      ...(schedule ? { schedule } : {}),
      ...(cover ? { cover: { ...cover, alt: cover.alt || `Affiche de l’émission ${title}` } } : {}),
      participants,
      ...(sortOrder !== undefined ? { sortOrder } : {}),
    },
  };
}

export function parseIntervenant(fd: FormData): Parsed<IntervenantInput> {
  const errors: FieldErrors = {};
  const name = text(fd, "name");
  if (!name) errors.name = "Le nom est obligatoire.";
  checkLength(errors, "name", name, 120, "Nom");
  const title = text(fd, "personTitle");
  checkLength(errors, "personTitle", title, 40, "Titre");
  const bio = text(fd, "bio");
  checkLength(errors, "bio", bio, 5000, "Présentation");
  const photo = parseImage(fd, "photo", errors);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const display = title ? `${title} ${name}` : name;
  return {
    ok: true,
    data: {
      name,
      ...(title ? { title } : {}),
      ...(bio ? { bio } : {}),
      ...(photo ? { photo: { ...photo, alt: photo.alt || `Photo de ${display}` } } : {}),
    },
  };
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

export function parseRecording(
  fd: FormData,
  known: { emissionIds: Set<string>; participantIds: Set<string> },
): Parsed<RecordingInput> {
  const errors: FieldErrors = {};
  const title = text(fd, "title");
  if (!title) errors.title = "Le titre est obligatoire.";
  checkLength(errors, "title", title, 200, "Titre");
  const emissionId = text(fd, "emissionId");
  if (!emissionId) errors.emissionId = "Choisissez l’émission.";
  else if (!known.emissionIds.has(emissionId)) errors.emissionId = "Cette émission n’existe plus.";
  const broadcastDate = text(fd, "broadcastDate");
  if (!isIsoDate(broadcastDate)) errors.broadcastDate = "Indiquez la date de diffusion (jour, mois, année).";
  const description = text(fd, "description");
  checkLength(errors, "description", description, 5000, "Description");
  const participantIds = [...new Set(fd.getAll("participantIds").map(String).filter(Boolean))];
  if (participantIds.some((id) => !known.participantIds.has(id))) errors.participantIds = "Un intervenant sélectionné n’existe plus.";
  const topics = [...new Set(text(fd, "topics").split(/[,;\n]/).map((t) => t.trim()).filter(Boolean))];
  if (topics.length > 10) errors.topics = "10 thèmes au maximum.";
  if (topics.some((t) => t.length > 40)) errors.topics = "Chaque thème : 40 caractères au maximum.";

  let audio: AudioAsset | undefined;
  const audioSrc = text(fd, "audioSrc");
  if (audioSrc) {
    if (!MEDIA_SRC.test(audioSrc) || !audioSrc.startsWith("/media/audio/")) errors.audio = "Fichier audio invalide : importez-le de nouveau.";
    else {
      const duration = Number(text(fd, "audioDuration"));
      const size = Number(text(fd, "audioSize"));
      audio = {
        src: audioSrc,
        ...(text(fd, "audioMime") ? { mimeType: text(fd, "audioMime") } : {}),
        ...(Number.isFinite(duration) && duration > 0 ? { durationSeconds: Math.round(duration) } : {}),
        ...(Number.isInteger(size) && size > 0 ? { sizeBytes: size } : {}),
        ...(text(fd, "audioFilename") ? { filename: text(fd, "audioFilename").slice(0, 200) } : {}),
      };
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      title,
      emissionId,
      broadcastDate,
      participantIds,
      ...(description ? { description } : {}),
      ...(topics.length > 0 ? { topics } : {}),
      ...(audio ? { audio } : {}),
    },
  };
}

export function parseTexts(fd: FormData): Parsed<SiteTexts> {
  const errors: FieldErrors = {};
  const presentation = text(fd, "presentation").split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
  if (presentation.length === 0) errors.presentation = "La présentation de la radio est obligatoire.";
  checkLength(errors, "presentation", presentation.join("\n\n"), 8000, "Présentation");
  const fields = {
    homeIntro: ["Texte d’accueil", 600],
    nature: ["Nature de la radio", 120],
    emissionsIntro: ["Introduction des émissions", 600],
    intervenantsIntro: ["Introduction des intervenants", 600],
    archivesIntro: ["Introduction des archives", 600],
    archivesEmpty: ["Message sans enregistrement", 400],
  } as const;
  const values = {} as Record<keyof typeof fields, string>;
  for (const [name, [label, max]] of Object.entries(fields) as [keyof typeof fields, readonly [string, number]][]) {
    values[name] = text(fd, name);
    if (!values[name]) errors[name] = `${label} : ce texte est obligatoire.`;
    checkLength(errors, name, values[name], max, label);
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { presentation, ...values } };
}

export function parseContact(fd: FormData): Parsed<ContactSettings> {
  const errors: FieldErrors = {};
  const introduction = text(fd, "introduction");
  checkLength(errors, "introduction", introduction, 600, "Introduction");
  const address = text(fd, "address");
  checkLength(errors, "address", address, 300, "Adresse");
  const phone = text(fd, "phone");
  if (phone && !internationalDigits(phone)) errors.phone = "Numéro de téléphone invalide (ex. +221 77 000 00 00).";
  const whatsapp = text(fd, "whatsapp");
  if (whatsapp && !internationalDigits(whatsapp)) errors.whatsapp = "Numéro WhatsApp invalide (ex. +221 77 000 00 00).";
  const email = text(fd, "email");
  if (email && !isEmail(email)) errors.email = "Adresse e-mail invalide.";
  const facebookUrl = text(fd, "facebookUrl");
  if (facebookUrl && !isHttpsUrlOn(facebookUrl, FACEBOOK_HOSTS))
    errors.facebookUrl = "Lien Facebook invalide : il doit commencer par https://www.facebook.com/.";
  const telegramUrl = text(fd, "telegramUrl");
  if (telegramUrl && !isHttpsUrlOn(telegramUrl, TELEGRAM_HOSTS)) errors.telegramUrl = "Lien Telegram invalide : il doit commencer par https://t.me/.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      introduction,
      address: optional(address) ?? null,
      addressVisible: fd.get("addressVisible") === "on",
      phone: optional(phone) ?? null,
      whatsapp: optional(whatsapp) ?? null,
      email: optional(email) ?? null,
      facebookUrl: optional(facebookUrl) ?? null,
      telegramUrl: optional(telegramUrl) ?? null,
    },
  };
}

export function parseSupport(fd: FormData): Parsed<SupportSettings> {
  const errors: FieldErrors = {};
  const message = text(fd, "message");
  checkLength(errors, "message", message, 400, "Message de soutien");
  const introduction = text(fd, "introduction");
  checkLength(errors, "introduction", introduction, 600, "Introduction");
  const privacy = text(fd, "privacy");
  checkLength(errors, "privacy", privacy, 1000, "Confidentialité");
  const instructions = text(fd, "instructions").split("\n").map((s) => s.trim()).filter(Boolean);
  if (instructions.length > 10) errors.instructions = "10 étapes au maximum.";
  if (instructions.some((s) => s.length > 300)) errors.instructions = "Chaque étape : 300 caractères au maximum.";

  const numbersRaw = fd.getAll("donationNumber").map((n) => String(n).trim());
  const numbers: DonationNumber[] = [];
  numbersRaw.forEach((number, i) => {
    if (!number) return;
    if (!internationalDigits(number)) errors.numbers = `Numéro de don invalide : « ${number.slice(0, 30)} ».`;
    const wave = fd.get(`donationWave${i}`) === "on";
    const orangeMoney = fd.get(`donationOrange${i}`) === "on";
    if (!wave && !orangeMoney) errors.numbers = `Cochez au moins un opérateur pour le numéro ${number.slice(0, 30)}.`;
    numbers.push({ number, wave, orangeMoney });
  });
  if (numbers.length > 6) errors.numbers = "6 numéros au maximum.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { message, introduction, numbers, instructions, privacy } };
}
