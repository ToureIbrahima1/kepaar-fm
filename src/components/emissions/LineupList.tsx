import Link from "next/link";
import { participantDisplayName } from "@/lib/domain/types";
import type { LineupEntry } from "@/lib/data/queries";
import { ParticipantAvatar } from "@/components/intervenants/ParticipantAvatar";

type LineupListProps = {
  lineup: LineupEntry[];
  /**
   * `text` : rôle + nom, sans lien (dans une carte déjà cliquable).
   * `profiles` : avec initiales/photo et lien vers le profil de chaque personne.
   */
  variant?: "text" | "profiles";
  /** Nombre de colonnes à partir des petits écrans (variante `profiles`). */
  columns?: 1 | 2;
  className?: string;
};

/** Intervenants d'une émission, chacun avec son rôle dans CETTE émission. */
export function LineupList({ lineup, variant = "text", columns = 2, className = "" }: LineupListProps) {
  if (lineup.length === 0) return null;

  if (variant === "text") {
    return (
      <dl className={`space-y-2.5 ${className}`}>
        {lineup.map(({ participant, role }) => (
          <div key={`${participant.id}-${role}`}>
            <dt className="text-xs font-semibold uppercase tracking-wider text-brand-green">{role}</dt>
            <dd className="font-medium text-brand-ink">{participantDisplayName(participant)}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <ul className={`grid gap-3 ${columns === 2 ? "sm:grid-cols-2" : ""} ${className}`}>
      {lineup.map(({ participant, role }) => (
        <li key={`${participant.id}-${role}`}>
          <Link
            href={`/intervenants/${participant.slug}`}
            className="group flex items-center gap-4 rounded-2xl border border-brand-blue/10 bg-white p-4 transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-frame"
          >
            <ParticipantAvatar participant={participant} sizes="56px" className="size-14" textClassName="text-lg" />
            <span className="min-w-0">
              <span className="block text-xs font-semibold uppercase tracking-wider text-brand-green">
                {role}
              </span>
              <span className="block font-semibold text-brand-blue group-hover:underline">
                {participantDisplayName(participant)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
