import Link from "next/link";
import { participantDisplayName, type Participant } from "@/lib/domain/types";
import { MediaImage } from "@/components/ui/MediaImage";

/** Carte de participant : photo, nom (avec titre éventuel), rôle. */
export function ParticipantCard({ participant }: { participant: Participant }) {
  const name = participantDisplayName(participant);
  return (
    <article className="group relative flex w-full flex-col items-center rounded-2xl border border-brand-blue/10 bg-white p-6 text-center shadow-sm transition-shadow hover:shadow-md">
      <MediaImage
        image={participant.photo}
        fallbackIcon="users"
        sizes="128px"
        className="size-28 rounded-full ring-4 ring-brand-blue/5"
      />
      <h3 className="mt-5 text-lg font-semibold text-brand-blue">
        <Link
          href={`/participants/${participant.slug}`}
          className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none"
        >
          {name}
        </Link>
      </h3>
      {participant.role && <p className="mt-1 text-sm text-brand-green">{participant.role}</p>}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl ring-brand-frame group-has-[:focus-visible]:ring-2"
      />
    </article>
  );
}
