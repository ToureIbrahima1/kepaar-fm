import type { Emission, Id, Participant, Recording } from "@/lib/domain/types";
import { SLUG_PATTERN } from "@/lib/domain/slug";
import { contentSource } from "./source";

/**
 * Requêtes du site public. Elles ne renvoient QUE le contenu publié :
 * un brouillon créé dans l'administration n'apparaît jamais sur le site.
 *
 * Cohérence des relations :
 * - le lien émission ↔ participant n'est stocké qu'à un seul endroit
 *   (`Emission.participantIds`) ; les deux sens en sont déduits, ils ne
 *   peuvent donc pas se contredire ;
 * - une référence vers un élément supprimé, dépublié ou inconnu est ignorée ;
 * - un doublon dans une liste de liens est fusionné ;
 * - deux éléments avec le même identifiant ou la même adresse bloquent
 *   l'affichage (erreur explicite) plutôt que de risquer une confusion.
 */

/** Enregistrement accompagné de son émission (pour l'affichage). */
export type RecordingWithEmission = Recording & { emission: Emission };

const isPublished = <T extends { status: string }>(item: T) => item.status === "published";

const byEmissionOrder = (a: Emission, b: Emission) =>
  (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
  a.title.localeCompare(b.title, "fr");

const byParticipantName = (a: Participant, b: Participant) =>
  a.name.localeCompare(b.name, "fr") || a.slug.localeCompare(b.slug);

/** Plus récents d'abord. */
const byBroadcastDateDesc = (a: Recording, b: Recording) =>
  b.broadcastDate.localeCompare(a.broadcastDate) || a.title.localeCompare(b.title, "fr");

/** Doublons d'une clé dans une liste (ex. deux participants avec le même slug). */
function duplicates<T>(items: T[], key: (item: T) => string): string[] {
  const seen = new Set<string>();
  const dups = new Set<string>();
  for (const item of items) {
    const k = key(item);
    if (seen.has(k)) dups.add(k);
    seen.add(k);
  }
  return [...dups];
}

/** Vérifie l'unicité des identifiants et des adresses ; lève une erreur sinon. */
export function assertContentIntegrity(data: {
  emissions: Emission[];
  participants: Participant[];
  recordings: Recording[];
}): void {
  const problems = [
    ...duplicates(data.emissions, (e) => e.id).map((v) => `identifiant d'émission en double : ${v}`),
    ...duplicates(data.emissions, (e) => e.slug).map((v) => `adresse d'émission en double : ${v}`),
    ...duplicates(data.participants, (p) => p.id).map((v) => `identifiant de participant en double : ${v}`),
    ...duplicates(data.participants, (p) => p.slug).map((v) => `adresse de participant en double : ${v}`),
    ...duplicates(data.recordings, (r) => r.id).map((v) => `identifiant d'enregistrement en double : ${v}`),
  ];
  if (problems.length > 0) {
    throw new Error(`Données incohérentes : ${problems.join(" ; ")}`);
  }
}

/** Liens dédoublonnés et limités aux éléments existants et publiés. */
function cleanLinks(ids: Id[], allowed: Map<Id, unknown>): Id[] {
  return [...new Set(ids)].filter((id) => allowed.has(id));
}

async function publishedData() {
  const [allEmissions, allParticipants, allRecordings] = await Promise.all([
    contentSource.listEmissions(),
    contentSource.listParticipants(),
    contentSource.listRecordings(),
  ]);
  assertContentIntegrity({
    emissions: allEmissions,
    participants: allParticipants,
    recordings: allRecordings,
  });

  const participants = allParticipants.filter(isPublished).sort(byParticipantName);
  const participantsById = new Map(participants.map((p) => [p.id, p]));

  const emissions = allEmissions
    .filter(isPublished)
    .map((e) => ({ ...e, participantIds: cleanLinks(e.participantIds, participantsById) }))
    .sort(byEmissionOrder);
  const emissionsById = new Map(emissions.map((e) => [e.id, e]));

  // Un enregistrement n'est visible que si son émission l'est aussi.
  const recordings: RecordingWithEmission[] = allRecordings
    .filter(isPublished)
    .flatMap((r) => {
      const emission = emissionsById.get(r.emissionId);
      return emission
        ? [{ ...r, participantIds: cleanLinks(r.participantIds, participantsById), emission }]
        : [];
    })
    .sort(byBroadcastDateDesc);

  return { emissions, participants, participantsById, recordings };
}

export async function getPublishedEmissions(): Promise<Emission[]> {
  return (await publishedData()).emissions;
}

export async function getPublishedParticipants(): Promise<Participant[]> {
  return (await publishedData()).participants;
}

export async function getPublishedRecordings(): Promise<RecordingWithEmission[]> {
  return (await publishedData()).recordings;
}

/** Participants publiés, indexés par identifiant (pour afficher les noms). */
export async function getParticipantsById(): Promise<Map<Id, Participant>> {
  return (await publishedData()).participantsById;
}

/** Page d'une émission : l'émission, ses participants et ses enregistrements. */
export async function getEmissionPage(slug: string) {
  const data = await publishedData();
  const emission = data.emissions.find((e) => e.slug === slug);
  if (!emission) return undefined;
  return {
    emission,
    participants: emission.participantIds.flatMap((id) => {
      const p = data.participantsById.get(id);
      return p ? [p] : [];
    }),
    recordings: data.recordings.filter((r) => r.emissionId === emission.id),
  };
}

/** Page d'un participant : le participant, ses émissions et ses enregistrements. */
export async function getParticipantPage(slug: string) {
  const data = await publishedData();
  const participant = data.participants.find((p) => p.slug === slug);
  if (!participant) return undefined;
  return {
    participant,
    emissions: data.emissions.filter((e) => e.participantIds.includes(participant.id)),
    recordings: data.recordings.filter((r) => r.participantIds.includes(participant.id)),
  };
}

/**
 * Vérifications légères utilisées par `src/proxy.ts` AVANT le rendu de la page,
 * pour répondre un vrai code HTTP 404 aux adresses inconnues.
 * Avec une base de données, elles deviendront une requête ciblée sur le slug.
 */
export async function isPublishedEmissionSlug(slug: string): Promise<boolean> {
  if (!SLUG_PATTERN.test(slug)) return false;
  return (await publishedData()).emissions.some((e) => e.slug === slug);
}

export async function isPublishedParticipantSlug(slug: string): Promise<boolean> {
  if (!SLUG_PATTERN.test(slug)) return false;
  return (await publishedData()).participants.some((p) => p.slug === slug);
}
