import Link from "next/link";
import { participantDisplayName } from "@/lib/domain/types";
import type { ParticipantWithAppearances } from "@/lib/data/queries";
import { ParticipantAvatar } from "./ParticipantAvatar";

/** Carte de participant : photo ou initiales, nom (avec titre), rôle dans chaque émission. */
export function ParticipantCard({ participant }: { participant: ParticipantWithAppearances }) {
  const name = participantDisplayName(participant);
  return (
    <article className="group relative flex w-full flex-col items-center rounded-2xl border border-brand-blue/10 bg-white p-6 text-center shadow-sm transition-shadow hover:shadow-md">
      <ParticipantAvatar
        participant={participant}
        sizes="112px"
        className="size-28 ring-4 ring-brand-blue/5"
        textClassName="text-3xl"
      />
      <h3 className="mt-5 text-lg font-semibold text-brand-blue">
        <Link
          href={`/intervenants/${participant.slug}`}
          className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none"
        >
          {name}
        </Link>
      </h3>
      {participant.appearances.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {participant.appearances.map(({ emission, roles }) => (
            <li key={emission.id} className="text-sm text-brand-ink/75">
              <span className="font-semibold text-brand-green">{roles.join(", ")}</span>
              <span aria-hidden="true"> · </span>
              <span className="sr-only"> dans l’émission </span>
              {emission.title}
            </li>
          ))}
        </ul>
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl ring-brand-frame group-has-[:focus-visible]:ring-2"
      />
    </article>
  );
}
