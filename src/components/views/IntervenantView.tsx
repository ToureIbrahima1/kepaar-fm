import Link from "next/link";
import { participantDisplayName } from "@/lib/domain/types";
import type { ParticipantWithAppearances } from "@/lib/data/queries";
import type { ArchiveItem } from "@/lib/archives/filter";
import { EmissionGrid } from "@/components/emissions/EmissionGrid";
import { ParticipantAvatar } from "@/components/intervenants/ParticipantAvatar";
import { RecordingCards } from "@/components/recordings/RecordingCard";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Page d'un intervenant (site public et aperçu de l'administration). Aucune biographie inventée. */
export function IntervenantView({ participant, recordings }: { participant: ParticipantWithAppearances; recordings: ArchiveItem[] }) {
  const name = participantDisplayName(participant);
  return (
    <>
      <section className="relative overflow-hidden bg-brand-blue text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-brand-frame/40 blur-3xl" />
        <Container className="relative flex flex-col items-center gap-8 py-14 text-center sm:flex-row sm:text-left">
          <ParticipantAvatar participant={participant} sizes="160px" className="size-36 ring-4 ring-white/20 sm:size-40" textClassName="text-4xl" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-white/70">Intervenant</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{name}</h1>
            {participant.appearances.length > 0 && (
              <ul className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                {participant.appearances.map(({ emission, roles }) => (
                  <li key={emission.id} className="rounded-full bg-white/10 px-4 py-1.5 text-sm ring-1 ring-white/20">
                    <span className="font-semibold">{roles.join(", ")}</span>
                    <span className="text-white/75"> · {emission.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Container>
      </section>

      <Container className="py-12 sm:py-16">
        {participant.bio && (
          <section aria-labelledby="bio-title" className="max-w-3xl">
            <SectionHeading id="bio-title" eyebrow="Présentation" title={`À propos de ${name}`} />
            <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-brand-ink/80">{participant.bio}</p>
          </section>
        )}

        <section aria-labelledby="emissions-title" className={participant.bio ? "mt-16" : ""}>
          <SectionHeading id="emissions-title" eyebrow="Programmes" title="Ses émissions" />
          <div className="mt-8">
            {participant.appearances.length > 0 ? (
              <EmissionGrid emissions={participant.appearances.map((a) => a.emission)} />
            ) : (
              <EmptyState icon="mic" title="Aucune émission associée pour le moment." />
            )}
          </div>
        </section>

        <section aria-labelledby="recordings-title" className="mt-16">
          <SectionHeading id="recordings-title" eyebrow="Réécouter" title="Enregistrements" />
          <div className="mt-8">
            {recordings.length > 0 ? (
              <RecordingCards items={recordings} />
            ) : (
              <EmptyState icon="archive" title="Aucun enregistrement n’est encore disponible." />
            )}
          </div>
        </section>

        <Link href="/intervenants" className="mt-12 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue hover:underline">
          <Icon name="arrowRight" className="size-4 rotate-180" />
          Tous les intervenants
        </Link>
      </Container>
    </>
  );
}
