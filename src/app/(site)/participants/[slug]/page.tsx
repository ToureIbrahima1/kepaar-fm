import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { participantDisplayName } from "@/lib/domain/types";
import { getParticipantPage, getParticipantsById, getPublishedParticipants } from "@/lib/data/queries";
import { EmissionGrid } from "@/components/emissions/EmissionGrid";
import { RecordingList } from "@/components/recordings/RecordingList";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { MediaImage } from "@/components/ui/MediaImage";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Voir emissions/[slug] : paramètre réservé tant qu'aucun profil n'est publié. */
const PLACEHOLDER_SLUG = "__aucun-participant__";

export async function generateStaticParams() {
  const participants = await getPublishedParticipants();
  if (participants.length === 0) return [{ slug: PLACEHOLDER_SLUG }];
  return participants.map((participant) => ({ slug: participant.slug }));
}

export async function generateMetadata({ params }: PageProps<"/participants/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getParticipantPage(slug);
  if (!page) return { title: "Participant introuvable" };
  return { title: participantDisplayName(page.participant) };
}

export default async function ParticipantPage({ params }: PageProps<"/participants/[slug]">) {
  const { slug } = await params;
  if (slug === PLACEHOLDER_SLUG) notFound();

  const page = await getParticipantPage(slug);
  if (!page) notFound();
  const { participant, emissions, recordings } = page;
  const participantsById = await getParticipantsById();
  const name = participantDisplayName(participant);

  return (
    <>
      <section className="bg-brand-blue text-white">
        <Container className="flex flex-col items-center gap-8 py-14 text-center sm:flex-row sm:text-left">
          <MediaImage
            image={participant.photo}
            fallbackIcon="users"
            sizes="160px"
            className="size-36 shrink-0 rounded-full ring-4 ring-white/20 sm:size-40"
          />
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-white/70">Participant</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{name}</h1>
            {participant.role && <p className="mt-2 text-lg text-white/85">{participant.role}</p>}
          </div>
        </Container>
      </section>

      <Container className="py-12 sm:py-16">
        {participant.bio && (
          <section aria-labelledby="bio-title" className="max-w-3xl">
            <SectionHeading id="bio-title" eyebrow="Présentation" title="Biographie" />
            <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-brand-ink/80">
              {participant.bio}
            </p>
          </section>
        )}

        <section aria-labelledby="emissions-title" className={participant.bio ? "mt-16" : ""}>
          <SectionHeading id="emissions-title" eyebrow="Programmes" title="Ses émissions" />
          <div className="mt-8">
            {emissions.length > 0 ? (
              <EmissionGrid emissions={emissions} />
            ) : (
              <EmptyState icon="mic" title="Aucune émission associée pour le moment" />
            )}
          </div>
        </section>

        <section aria-labelledby="recordings-title" className="mt-16">
          <SectionHeading id="recordings-title" eyebrow="Réécouter" title="Enregistrements" />
          <div className="mt-8">
            <RecordingList recordings={recordings} participantsById={participantsById} />
          </div>
        </section>

        <Link
          href="/participants"
          className="mt-12 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue hover:underline"
        >
          <Icon name="arrowRight" className="size-4 rotate-180" />
          Tous les participants
        </Link>
      </Container>
    </>
  );
}
