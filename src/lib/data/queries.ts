import { cache } from "react";
import type { Emission, EmissionParticipant, Id, Participant, Recording } from "@/lib/domain/types";
import { participantDisplayName } from "@/lib/domain/types";
import { hasPublicContact, toPublicContact } from "@/lib/domain/contact";
import { operatorsLabel, usableNumbers } from "@/lib/domain/donations";
import { normalizeForSearch, type ArchiveData, type ArchiveItem } from "@/lib/archives/filter";
import { previewSource, publishedSource, type ContentSource, type PreviewArea } from "./source";

/**
 * Requêtes du site. Avec `publishedSource` (fonctions exportées ci-dessous), elles ne
 * renvoient QUE le contenu publié : un brouillon n'apparaît jamais sur le site public.
 * Les aperçus de l'administration utilisent les mêmes requêtes sur `previewSource()`
 * (`previewQueries()`), pour montrer un brouillon exactement comme il sera publié.
 *
 * Cohérence des relations :
 * - le lien émission ↔ intervenant (avec le rôle dans l'émission) n'est stocké qu'à un
 *   seul endroit (`Emission.participants`) ; les deux sens en sont déduits ;
 * - une référence vers un élément supprimé, dépublié ou inconnu est ignorée ;
 * - un doublon dans une liste de liens est fusionné ;
 * - deux éléments avec le même identifiant ou la même adresse, ou un lien sans rôle,
 *   bloquent l'affichage (erreur explicite) plutôt que de risquer une confusion.
 */

/** Une personne et son rôle dans une émission donnée. */
export type LineupEntry = { participant: Participant; role: string };

/** Émission accompagnée de ses intervenants (publiés) et de leur rôle. */
export type EmissionWithLineup = Emission & { lineup: LineupEntry[] };

/** Une émission où intervient une personne, avec son ou ses rôles dans CETTE émission. */
export type Appearance = { emission: EmissionWithLineup; roles: string[] };

/** Intervenant accompagné des émissions où il intervient. */
export type ParticipantWithAppearances = Participant & { appearances: Appearance[] };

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

/** Doublons d'une clé dans une liste (ex. deux intervenants avec le même slug). */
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

/** Vérifie l'unicité des identifiants et des adresses, et la présence des rôles. */
export function assertContentIntegrity(data: {
  emissions: Emission[];
  participants: Participant[];
  recordings: Recording[];
}): void {
  const problems = [
    ...duplicates(data.emissions, (e) => e.id).map((v) => `identifiant d'émission en double : ${v}`),
    ...duplicates(data.emissions, (e) => e.slug).map((v) => `adresse d'émission en double : ${v}`),
    ...duplicates(data.participants, (p) => p.id).map((v) => `identifiant d'intervenant en double : ${v}`),
    ...duplicates(data.participants, (p) => p.slug).map((v) => `adresse d'intervenant en double : ${v}`),
    ...duplicates(data.recordings, (r) => r.id).map((v) => `identifiant d'enregistrement en double : ${v}`),
    ...duplicates(data.recordings, (r) => r.slug).map((v) => `adresse d'enregistrement en double : ${v}`),
    ...data.emissions.flatMap((e) =>
      (e.participants ?? [])
        .filter((link) => link.role.trim() === "")
        .map((link) => `rôle manquant pour ${link.participantId} dans l'émission ${e.id}`),
    ),
  ];
  if (problems.length > 0) {
    throw new Error(`Données incohérentes : ${problems.join(" ; ")}`);
  }
}

/** Liens dédoublonnés et limités aux éléments existants et publiés. */
function cleanLinks(ids: Id[], allowed: Map<Id, unknown>): Id[] {
  return [...new Set(ids)].filter((id) => allowed.has(id));
}

/** Intervenants d'une émission : doublons (même personne, même rôle) fusionnés, personnes publiées seulement. */
function cleanLineup(
  links: EmissionParticipant[],
  participantsById: Map<Id, Participant>,
): { links: EmissionParticipant[]; lineup: LineupEntry[] } {
  const seen = new Set<string>();
  const kept: EmissionParticipant[] = [];
  const lineup: LineupEntry[] = [];
  for (const link of links) {
    const role = link.role.trim();
    const key = `${link.participantId}\u0000${role}`;
    const participant = participantsById.get(link.participantId);
    if (!participant || seen.has(key)) continue;
    seen.add(key);
    kept.push({ participantId: link.participantId, role });
    lineup.push({ participant, role });
  }
  return { links: kept, lineup };
}

type ContentData = {
  emissions: EmissionWithLineup[];
  participants: ParticipantWithAppearances[];
  participantsById: Map<Id, Participant>;
  recordings: RecordingWithEmission[];
};

async function loadContent(source: ContentSource): Promise<ContentData> {
  const [allEmissions, allParticipants, allRecordings] = await Promise.all([
    source.listEmissions(),
    source.listParticipants(),
    source.listRecordings(),
  ]);
  assertContentIntegrity({ emissions: allEmissions, participants: allParticipants, recordings: allRecordings });

  const publishedParticipants = allParticipants.filter(isPublished).sort(byParticipantName);
  const participantsById = new Map(publishedParticipants.map((p) => [p.id, p]));

  const emissions: EmissionWithLineup[] = allEmissions
    .filter(isPublished)
    .map((e) => {
      const { links, lineup } = cleanLineup(e.participants ?? [], participantsById);
      return { ...e, participants: links, lineup };
    })
    .sort(byEmissionOrder);
  const emissionsById = new Map(emissions.map((e) => [e.id, e]));

  // Sens inverse, déduit des émissions : où intervient chaque personne, et avec quel rôle.
  const participants: ParticipantWithAppearances[] = publishedParticipants.map((participant) => ({
    ...participant,
    appearances: emissions.flatMap((emission) => {
      const roles = emission.lineup.filter((entry) => entry.participant.id === participant.id).map((entry) => entry.role);
      return roles.length > 0 ? [{ emission, roles }] : [];
    }),
  }));

  // Un enregistrement n'est visible que si son émission l'est aussi.
  const recordings: RecordingWithEmission[] = allRecordings
    .filter(isPublished)
    .flatMap((r) => {
      const emission = emissionsById.get(r.emissionId);
      return emission ? [{ ...r, participantIds: cleanLinks(r.participantIds ?? [], participantsById), emission }] : [];
    })
    .sort(byBroadcastDateDesc);

  return { emissions, participants, participantsById, recordings };
}

function toArchiveItem(recording: RecordingWithEmission, data: ContentData): ArchiveItem {
  const emission = data.emissions.find((e) => e.id === recording.emissionId);
  const participants = recording.participantIds.flatMap((id) => {
    const participant = data.participantsById.get(id);
    if (!participant) return [];
    // Rôle affiché seulement si la personne fait partie de l'émission.
    const roles = emission?.lineup.filter((l) => l.participant.id === id).map((l) => l.role) ?? [];
    return [{ slug: participant.slug, name: participantDisplayName(participant), role: roles.join(", ") || undefined }];
  });
  const topics = [...new Set((recording.topics ?? []).map((t) => t.trim()).filter(Boolean))];
  return {
    id: recording.id,
    slug: recording.slug,
    title: recording.title,
    description: recording.description,
    broadcastDate: recording.broadcastDate,
    durationSeconds: recording.audio?.durationSeconds,
    audioSrc: recording.audio?.src,
    topics,
    emission: { slug: recording.emission.slug, title: recording.emission.title, cover: recording.emission.cover },
    participants,
    searchText: normalizeForSearch(
      [recording.title, recording.description, recording.emission.title, ...participants.map((p) => p.name), ...topics]
        .filter(Boolean)
        .join(" "),
    ),
  };
}

/** Jeu complet de requêtes sur une source donnée. */
export function createQueries(source: ContentSource) {
  // Une seule lecture de la source par requête HTTP, même si plusieurs composants l'utilisent.
  const content = cache(() => loadContent(source));

  async function getArchive(): Promise<ArchiveData> {
    const data = await content();
    const items = data.recordings.map((r) => toArchiveItem(r, data));
    const topics = [...new Set(items.flatMap((i) => i.topics))].sort((a, b) => a.localeCompare(b, "fr"));
    return {
      items,
      emissions: data.emissions.map((e) => ({
        slug: e.slug,
        title: e.title,
        cover: e.cover,
        lineup: e.lineup.map(({ participant, role }) => ({ slug: participant.slug, name: participantDisplayName(participant), role })),
        count: items.filter((i) => i.emission.slug === e.slug).length,
      })),
      participants: data.participants.map((p) => ({ slug: p.slug, name: participantDisplayName(p) })),
      topics,
    };
  }

  async function getContact() {
    return toPublicContact(await source.getContact());
  }

  async function getSupport() {
    const settings = await source.getSupport();
    return {
      message: settings.message.trim(),
      introduction: settings.introduction.trim(),
      numbers: usableNumbers(settings).map((n) => ({ ...n, operators: operatorsLabel(n) })),
      instructions: settings.instructions.map((s) => s.trim()).filter(Boolean),
      privacy: settings.privacy.trim(),
    };
  }

  return {
    getPublishedEmissions: async () => (await content()).emissions,
    getPublishedParticipants: async () => (await content()).participants,
    getPublishedRecordings: async () => (await content()).recordings,
    getArchive,
    /** Derniers enregistrements publiés (accueil). */
    getLatestArchiveItems: async (limit: number) => {
      const data = await content();
      return data.recordings.slice(0, limit).map((r) => toArchiveItem(r, data));
    },
    /** Page d'une émission : l'émission avec ses intervenants, et ses enregistrements. */
    getEmissionPage: async (slug: string) => {
      const data = await content();
      const emission = data.emissions.find((e) => e.slug === slug);
      if (!emission) return undefined;
      return {
        emission,
        recordings: data.recordings.filter((r) => r.emissionId === emission.id).map((r) => toArchiveItem(r, data)),
      };
    },
    /** Page d'un intervenant : ses émissions (et rôles), et ses enregistrements. */
    getParticipantPage: async (slug: string) => {
      const data = await content();
      const participant = data.participants.find((p) => p.slug === slug);
      if (!participant) return undefined;
      return {
        participant,
        recordings: data.recordings.filter((r) => r.participantIds.includes(participant.id)).map((r) => toArchiveItem(r, data)),
      };
    },
    /** Un enregistrement (aperçu dans l'administration). */
    getRecordingItem: async (id: string) => {
      const data = await content();
      const recording = data.recordings.find((r) => r.id === id);
      return recording ? toArchiveItem(recording, data) : undefined;
    },
    getTexts: () => source.getTexts(),
    /** Coordonnées publiques (accueil, pied de page, page Contact) : une seule lecture. */
    getContact,
    getSupport,
  };
}

export type Queries = ReturnType<typeof createQueries>;
export type PublicContactDetails = Awaited<ReturnType<Queries["getContact"]>>;
export type SupportPageData = Awaited<ReturnType<Queries["getSupport"]>>;
export { hasPublicContact };

/** Requêtes du site public : contenu publié uniquement. */
export const publicQueries = createQueries(publishedSource);
export const {
  getPublishedEmissions,
  getPublishedParticipants,
  getPublishedRecordings,
  getArchive,
  getLatestArchiveItems,
  getEmissionPage,
  getParticipantPage,
  getTexts,
  getContact,
  getSupport,
} = publicQueries;

/** Requêtes d'aperçu (administration uniquement) : versions de travail, sans cache. */
export function previewQueries(canRead: (area: PreviewArea) => boolean): Queries {
  return createQueries(previewSource(canRead));
}
