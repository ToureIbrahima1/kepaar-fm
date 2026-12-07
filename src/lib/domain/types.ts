/**
 * Modèle de données du site, indépendant de la source (fichiers, Supabase…).
 *
 * Pensé pour le futur espace administrateur :
 * - chaque entité a un identifiant stable (`id`) distinct de son adresse (`slug`) ;
 * - émissions et enregistrements ont un statut de publication ;
 * - les relations sont exprimées par identifiants (plusieurs-à-plusieurs) :
 *   une émission ↔ plusieurs participants, un participant ↔ plusieurs émissions ;
 *   un enregistrement → une émission, et ↔ plusieurs participants ;
 * - le rôle d'une personne (Cheikh, présentateur…) est propre à CHAQUE émission :
 *   il est porté par le lien émission ↔ participant, pas par la personne.
 */

export type Id = string;

/** `draft` : visible seulement dans l'administration. `published` : visible sur le site. */
export type PublicationStatus = "draft" | "published";

/** Image (affiche d'émission, photo d'intervenant). */
export type ImageAsset = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

/** Fichier audio téléversé. */
export type AudioAsset = {
  src: string;
  /** Durée réelle du fichier (lue à l'import), jamais estimée ni inventée. */
  durationSeconds?: number;
  mimeType?: string;
  /** Taille du fichier en octets. */
  sizeBytes?: number;
  /** Nom d'origine du fichier (affiché seulement dans l'administration). */
  filename?: string;
};

/**
 * Lien entre une émission et une personne, avec son rôle dans CETTE émission
 * (ex. « Cheikh », « Présentateur », « Présentatrice »).
 */
export type EmissionParticipant = {
  participantId: Id;
  role: string;
};

export type Emission = {
  id: Id;
  /** Adresse publique : /emissions/{slug} */
  slug: string;
  title: string;
  /** Courte présentation fournie par la radio, facultative (jamais inventée). */
  description?: string;
  /**
   * Informations de programmation fournies par la radio (jours, heures, fréquence),
   * en texte libre, facultatives : jamais inventées.
   */
  schedule?: string;
  /** Affiche ou couverture de l'émission, affichée entière (jamais recadrée). */
  cover?: ImageAsset;
  /** Intervenants et leur rôle dans l'émission, dans l'ordre d'affichage. */
  participants: EmissionParticipant[];
  status: PublicationStatus;
  /** Ordre d'affichage choisi par l'équipe (croissant). */
  sortOrder?: number;
  createdAt: string;
  updatedAt: string;
};

export type Participant = {
  id: Id;
  /** Adresse publique : /intervenants/{slug} */
  slug: string;
  /** Titre placé avant le nom, facultatif (ex. « Dr », « Oustaze », « Sokhna »). */
  title?: string;
  name: string;
  /** Biographie fournie par la radio, facultative (jamais inventée). */
  bio?: string;
  photo?: ImageAsset;
  status: PublicationStatus;
  createdAt: string;
  updatedAt: string;
};

export type Recording = {
  id: Id;
  /** Adresse stable, unique (prévue pour une future page par enregistrement). */
  slug: string;
  title: string;
  /** Description fournie par la radio, facultative (jamais inventée). */
  description?: string;
  /** Date de diffusion, format ISO AAAA-MM-JJ. */
  broadcastDate: string;
  emissionId: Id;
  /**
   * Intervenants de CET enregistrement (un invité ponctuel est possible).
   * Dans l'administration, pré-remplis avec ceux de l'émission, puis modifiables.
   */
  participantIds: Id[];
  /** Thèmes facultatifs saisis par l'équipe ; aucune catégorie n'est créée d'avance. */
  topics?: string[];
  /** Fichier audio ; absent tant qu'il n'a pas été importé (lecture alors indisponible). */
  audio?: AudioAsset;
  status: PublicationStatus;
  createdAt: string;
  updatedAt: string;
};

/** Nom affiché d'un participant : « Titre Nom », ou « Nom ». */
export function participantDisplayName(participant: Pick<Participant, "title" | "name">): string {
  return participant.title ? `${participant.title} ${participant.name}` : participant.name;
}
