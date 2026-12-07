import type { ParticipantWithAppearances } from "@/lib/data/queries";
import { EmptyState } from "@/components/ui/EmptyState";
import { ParticipantCard } from "./ParticipantCard";

type ParticipantGridProps = {
  participants: ParticipantWithAppearances[];
  /** Variante compacte (moins de colonnes, état vide sans texte). */
  compact?: boolean;
  emptyTitle?: string;
};

/** Grille des intervenants, ou état vide tant qu'aucun profil n'est publié. */
export function ParticipantGrid({
  participants,
  compact = false,
  emptyTitle = "Aucun intervenant n’est publié pour le moment.",
}: ParticipantGridProps) {
  if (participants.length === 0) {
    return (
      <EmptyState icon="users" title={emptyTitle} />
    );
  }
  return (
    <ul
      className={`grid gap-6 sm:grid-cols-2 ${compact ? "lg:grid-cols-3" : "lg:grid-cols-3 xl:grid-cols-4"}`}
    >
      {participants.map((participant) => (
        <li key={participant.id} className="flex">
          <ParticipantCard participant={participant} />
        </li>
      ))}
    </ul>
  );
}
