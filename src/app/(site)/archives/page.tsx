import type { Metadata } from "next";
import { site } from "@/config/site";
import { getParticipantsById, getPublishedRecordings } from "@/lib/data/queries";
import { RecordingList } from "@/components/recordings/RecordingList";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Archives audio",
  description: `Réécouter les émissions de ${site.name}.`,
};

export default async function ArchivesPage() {
  const [recordings, participantsById] = await Promise.all([
    getPublishedRecordings(),
    getParticipantsById(),
  ]);
  return (
    <>
      <PageHero eyebrow="Réécouter" title="Archives audio">
        <p>Les émissions de {site.name}, disponibles en réécoute.</p>
      </PageHero>
      <Section>
        <h2 className="sr-only">Enregistrements</h2>
        <RecordingList
          recordings={recordings}
          participantsById={participantsById}
          emptyTitle="Les archives audio sont en préparation"
          emptyAction={
            <ButtonLink href="/emissions" variant="outline" icon="arrowRight">
              Découvrir nos émissions
            </ButtonLink>
          }
        />
      </Section>
    </>
  );
}
