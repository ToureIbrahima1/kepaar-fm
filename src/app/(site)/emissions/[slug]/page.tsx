import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEmissionPage, getParticipantsById, getPublishedEmissions } from "@/lib/data/queries";
import { ParticipantGrid } from "@/components/participants/ParticipantGrid";
import { RecordingList } from "@/components/recordings/RecordingList";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { MediaImage } from "@/components/ui/MediaImage";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";

/**
 * Avec Cache Components, generateStaticParams ne peut pas renvoyer une liste
 * vide : tant qu'aucune émission n'est publiée, un paramètre réservé est
 * renvoyé, qui aboutit à la page « introuvable ».
 */
const PLACEHOLDER_SLUG = "__aucune-emission__";

export async function generateStaticParams() {
  const emissions = await getPublishedEmissions();
  if (emissions.length === 0) return [{ slug: PLACEHOLDER_SLUG }];
  return emissions.map((emission) => ({ slug: emission.slug }));
}

export async function generateMetadata({ params }: PageProps<"/emissions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getEmissionPage(slug);
  if (!page) return { title: "Émission introuvable" };
  return { title: page.emission.title, description: page.emission.description };
}

export default async function EmissionPage({ params }: PageProps<"/emissions/[slug]">) {
  const { slug } = await params;
  if (slug === PLACEHOLDER_SLUG) notFound();

  const page = await getEmissionPage(slug);
  if (!page) notFound();
  const { emission, participants, recordings } = page;
  const participantsById = await getParticipantsById();

  return (
    <>
      <PageHero eyebrow="Émission" title={emission.title}>
        <p>{emission.description}</p>
      </PageHero>

      <Container className="py-12 sm:py-16">
        <MediaImage
          image={emission.cover}
          fallbackIcon="mic"
          sizes="(min-width: 768px) 768px, 100vw"
          className="aspect-[16/9] max-w-3xl rounded-2xl"
        />

        <section aria-labelledby="participants-title" className="mt-16">
          <SectionHeading id="participants-title" eyebrow="Les voix" title="Participants" />
          <div className="mt-8">
            <ParticipantGrid
              participants={participants}
              compact
              emptyTitle="Les participants de cette émission seront bientôt présentés"
            />
          </div>
        </section>

        <section aria-labelledby="recordings-title" className="mt-16">
          <SectionHeading id="recordings-title" eyebrow="Réécouter" title="Enregistrements" />
          <div className="mt-8">
            <RecordingList recordings={recordings} participantsById={participantsById} hideEmission />
          </div>
        </section>

        <Link
          href="/emissions"
          className="mt-12 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue hover:underline"
        >
          <Icon name="arrowRight" className="size-4 rotate-180" />
          Retour au catalogue
        </Link>
      </Container>
    </>
  );
}
