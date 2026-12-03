import type {
  AudioAsset,
  Emission,
  Id,
  ImageAsset,
  Participant,
  Recording,
} from "@/lib/domain/types";

/**
 * CONTRAT DU FUTUR ESPACE ADMINISTRATEUR — définitions de types uniquement.
 *
 * Rien n'est implémenté ici. Ce fichier fixe les opérations dont l'équipe
 * aura besoin, pour que le site public et l'administration partagent le même
 * modèle de données (src/lib/domain/types.ts). L'implémentation (Supabase :
 * base, stockage des fichiers, authentification) viendra à l'étape dédiée.
 *
 * Identifiants et adresses :
 * - `id` est attribué par la base à la création, unique et définitif ;
 * - `slug` est généré à la création (`uniqueSlug`, src/lib/domain/slug.ts),
 *   unique, et n'est PAS recalculé quand le nom change : il ne figure donc pas
 *   dans les données modifiables ; seul `changeSlug` le modifie, volontairement ;
 * - les liens entre données passent toujours par `id`, jamais par le nom.
 *
 * Cohérence des relations (garanties attendues de l'implémentation) :
 * - liens émission ↔ participant et enregistrement ↔ participant dans des tables
 *   de liaison, avec clé unique (pas de doublon) et suppression en cascade ;
 * - supprimer un participant retire automatiquement tous ses liens ;
 * - supprimer une émission est refusé tant qu'elle a des enregistrements
 *   (les dépublier ou les rattacher ailleurs d'abord) ;
 * - le site public ignore de toute façon les liens vers un contenu absent ou
 *   dépublié (src/lib/data/queries.ts).
 */

type Editable<T> = Omit<T, "id" | "slug" | "createdAt" | "updatedAt" | "status">;

export type EmissionInput = Omit<Editable<Emission>, "cover" | "participantIds">;
export type ParticipantInput = Omit<Editable<Participant>, "photo">;
export type RecordingInput = Omit<Editable<Recording>, "audio" | "participantIds">;

/** Fichier envoyé depuis le formulaire d'administration. */
export type Upload = { file: Blob; fileName: string };

export interface AdminContentService {
  // 1. Émissions : ajouter, modifier, publier, dépublier.
  createEmission(input: EmissionInput): Promise<Emission>;
  updateEmission(id: Id, input: Partial<EmissionInput>): Promise<Emission>;
  publishEmission(id: Id): Promise<Emission>;
  unpublishEmission(id: Id): Promise<Emission>;
  deleteEmission(id: Id): Promise<void>;

  // 2. Photo de couverture propre à chaque émission.
  setEmissionCover(id: Id, upload: Upload, alt: string): Promise<ImageAsset>;

  // 3. Profils des Cheikhs et autres participants (photo, nom, biographie facultative).
  createParticipant(input: ParticipantInput): Promise<Participant>;
  updateParticipant(id: Id, input: Partial<ParticipantInput>): Promise<Participant>;
  setParticipantPhoto(id: Id, upload: Upload, alt: string): Promise<ImageAsset>;
  publishParticipant(id: Id): Promise<Participant>;
  unpublishParticipant(id: Id): Promise<Participant>;
  deleteParticipant(id: Id): Promise<void>;

  // 4. Liens plusieurs-à-plusieurs émissions ↔ participants (remplace la liste complète).
  setEmissionParticipants(emissionId: Id, participantIds: Id[]): Promise<void>;

  // 5. Enregistrements audio : titre, date, émission, participants, fichier.
  createRecording(input: RecordingInput, audio: Upload): Promise<Recording>;
  updateRecording(id: Id, input: Partial<RecordingInput>): Promise<Recording>;
  setRecordingParticipants(recordingId: Id, participantIds: Id[]): Promise<void>;
  replaceRecordingAudio(id: Id, audio: Upload): Promise<AudioAsset>;
  publishRecording(id: Id): Promise<Recording>;
  unpublishRecording(id: Id): Promise<Recording>;
  deleteRecording(id: Id): Promise<void>;

  // Changement volontaire d'adresse (rare ; les anciens liens ne fonctionneront plus).
  changeSlug(kind: "emission" | "participant", id: Id, newSlug: string): Promise<void>;
}
