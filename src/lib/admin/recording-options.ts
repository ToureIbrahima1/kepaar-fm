import type { EmissionData, IntervenantData } from "@/lib/data/entities";
import { adminList, entryTitle } from "./content";

/** Listes de choix du formulaire d'enregistrement (émissions, intervenants, intervenants par émission). */
export async function recordingOptions() {
  const [emissions, participants] = await Promise.all([adminList<EmissionData>("emission"), adminList<IntervenantData>("intervenant")]);
  return {
    emissions: emissions.map((e) => ({ id: e.id, label: e.working.title })),
    participants: participants.map((p) => ({ id: p.id, label: entryTitle("intervenant", p.working) })).sort((a, b) => a.label.localeCompare(b.label, "fr")),
    lineups: Object.fromEntries(emissions.map((e) => [e.id, [...new Set(e.working.participants.map((l) => l.participantId))]])),
  };
}
