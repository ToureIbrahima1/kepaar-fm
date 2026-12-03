import { site } from "@/config/site";
import type { Participant } from "@/lib/domain/types";
import { EmptyState } from "@/components/ui/EmptyState";
import { ParticipantCard } from "./ParticipantCard";

type ParticipantGridProps = {
  participants: Participant[];
  /** Variante compacte (ex. page d'une émission). */
  compact?: boolean;
  emptyTitle?: string;
};

/** Grille des participants, ou état vide tant qu'aucun profil n'est publié. */
export function ParticipantGrid({
  participants,
  compact = false,
  emptyTitle = "Les participants seront bientôt présentés",
}: ParticipantGridProps) {
  if (participants.length === 0) {
    return (
      <EmptyState icon="users" title={emptyTitle}>
        {compact
          ? null
          : `Cette page accueillera la présentation des personnes qui font vivre ${site.name}.`}
      </EmptyState>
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
