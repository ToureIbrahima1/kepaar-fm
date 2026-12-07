import type { Emission, Participant, PublicationStatus, Recording } from "@/lib/domain/types";
import type { EntryRecord } from "./store";

/** Contenu stocké en JSON (sans identifiant, adresse, statut ni dates, gérés par la base). */
type Stored<T> = Omit<T, "id" | "slug" | "status" | "createdAt" | "updatedAt">;

export type EmissionData = Stored<Emission>;
export type IntervenantData = Stored<Participant>;
export type RecordingData = Stored<Recording>;

/** Reconstitue l'objet du modèle à partir d'une version stockée. */
export function hydrate<T>(record: EntryRecord<unknown>, data: T, status: PublicationStatus) {
  return {
    ...data,
    id: record.id,
    slug: record.slug,
    status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function toStored<T extends { id: string; slug: string; status: PublicationStatus; createdAt: string; updatedAt: string }>(
  item: T,
): Stored<T> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, slug, status, createdAt, updatedAt, ...rest } = item;
  return rest;
}
