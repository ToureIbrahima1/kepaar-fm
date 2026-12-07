import Link from "next/link";
import type { EmissionWithLineup } from "@/lib/data/queries";
import type { ArchiveItem } from "@/lib/archives/filter";
import { LineupList } from "@/components/emissions/LineupList";
import { PosterImage } from "@/components/emissions/PosterImage";
import { RecordingCards } from "@/components/recordings/RecordingCard";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Page d'une émission (site public et aperçu de l'administration). */
export function EmissionView({ emission, recordings }: { emission: EmissionWithLineup; recordings: ArchiveItem[] }) {
  return (
    <>
      <PageHero eyebrow="Émission" title={emission.title}>
        {emission.description && <p className="whitespace-pre-line">{emission.description}</p>}
        {emission.schedule && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold ring-1 ring-white/20">
            <Icon name="clock" className="size-4" />
            {emission.schedule}
          </p>
        )}
      </PageHero>

      <Container className="py-12 sm:py-16">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          <PosterImage image={emission.cover} variant="natural" preload className="rounded-3xl border border-brand-blue/10" />

          <section aria-labelledby="intervenants-title">
            <SectionHeading id="intervenants-title" eyebrow="Les voix" title="Intervenants" />
            <div className="mt-8">
              {emission.lineup.length > 0 ? (
                <LineupList lineup={emission.lineup} variant="profiles" columns={1} />
              ) : (
                <EmptyState icon="users" title="Aucun intervenant n’est encore associé à cette émission." />
              )}
            </div>
          </section>
        </div>

        <section aria-labelledby="recordings-title" className="mt-16">
          <SectionHeading id="recordings-title" eyebrow="Réécouter" title="Enregistrements" />
          <div className="mt-8">
            {recordings.length > 0 ? (
              <>
                <RecordingCards items={recordings} hideEmission />
                <Link
                  href={`/archives?emission=${emission.slug}`}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-green hover:underline"
                >
                  Rechercher dans les archives de l’émission
                  <Icon name="arrowRight" className="size-4" />
                </Link>
              </>
            ) : (
              <EmptyState icon="archive" title="Aucun enregistrement n’est encore disponible pour cette émission." />
            )}
          </div>
        </section>

        <Link href="/emissions" className="mt-12 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue hover:underline">
          <Icon name="arrowRight" className="size-4 rotate-180" />
          Toutes les émissions
        </Link>
      </Container>
    </>
  );
}
