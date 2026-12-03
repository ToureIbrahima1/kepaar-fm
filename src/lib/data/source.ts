import type { Emission, Participant, Recording } from "@/lib/domain/types";

/**
 * Source de données brute (toutes les entrées, quel que soit leur statut).
 *
 * C'est le SEUL point à remplacer pour brancher une vraie base (Supabase) :
 * les pages et composants ne lisent jamais la source directement, ils passent
 * par les requêtes publiques de `queries.ts`.
 */
export interface ContentSource {
  listEmissions(): Promise<Emission[]>;
  listParticipants(): Promise<Participant[]>;
  listRecordings(): Promise<Recording[]>;
}

/**
 * Source actuelle : vide. Aucune donnée fictive ne doit y être ajoutée ;
 * les contenus réels arriveront par l'espace administrateur.
 */
const emptySource: ContentSource = {
  listEmissions: async () => [],
  listParticipants: async () => [],
  listRecordings: async () => [],
};

export const contentSource: ContentSource = emptySource;
