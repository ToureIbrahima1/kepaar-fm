/**
 * Modèle de données du site, indépendant de la source (fichiers, Supabase…).
 *
 * Pensé pour le futur espace administrateur :
 * - chaque entité a un identifiant stable (`id`) distinct de son adresse (`slug`) ;
 * - émissions et enregistrements ont un statut de publication ;
 * - les relations sont exprimées par identifiants (plusieurs-à-plusieurs) :
 *   une émission ↔ plusieurs participants, un participant ↔ plusieurs émissions ;
 *   un enregistrement → une émission, et ↔ plusieurs participants.
 */

export type Id = string;

/** `draft` : visible seulement dans l'administration. `published` : visible sur le site. */
export type PublicationStatus = "draft" | "published";

/** Image téléversée (couverture d'émission, photo de participant). */
export type ImageAsset = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

/** Fichier audio téléversé. */
export type AudioAsset = {
  src: string;
  durationSeconds?: number;
  mimeType?: string;
};

export type Emission = {
  id: Id;
  /** Adresse publique : /emissions/{slug} */
  slug: string;
  title: string;
  /** Courte présentation (une à deux phrases), affichée sur la carte. */
  description: string;
  cover?: ImageAsset;
  participantIds: Id[];
  status: PublicationStatus;
  /** Ordre d'affichage choisi par l'équipe (croissant). */
  sortOrder?: number;
  createdAt: string;
  updatedAt: string;
};

export type Participant = {
  id: Id;
  /** Adresse publique : /participants/{slug} */
  slug: string;
  /** Titre placé avant le nom, facultatif (ex. « Cheikh »). */
  title?: string;
  name: string;
  /** Rôle à la radio, facultatif (ex. animateur, intervenant). */
  role?: string;
  bio?: string;
  photo?: ImageAsset;
  status: PublicationStatus;
  createdAt: string;
  updatedAt: string;
};

export type Recording = {
  id: Id;
  title: string;
  /** Date de diffusion, format ISO AAAA-MM-JJ. */
  broadcastDate: string;
  emissionId: Id;
  participantIds: Id[];
  audio: AudioAsset;
  status: PublicationStatus;
  createdAt: string;
  updatedAt: string;
};

/** Nom affiché d'un participant : « Cheikh Nom », ou « Nom ». */
export function participantDisplayName(participant: Pick<Participant, "title" | "name">): string {
  return participant.title ? `${participant.title} ${participant.name}` : participant.name;
}
