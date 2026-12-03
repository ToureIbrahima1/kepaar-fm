import type { Metadata } from "next";
import { site } from "@/config/site";
import { getPublishedParticipants } from "@/lib/data/queries";
import { ParticipantGrid } from "@/components/participants/ParticipantGrid";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Nos participants",
  description: `Les voix de ${site.name} : les Cheikhs et les autres participants.`,
};

export default async function ParticipantsPage() {
  const participants = await getPublishedParticipants();
  return (
    <>
      <PageHero eyebrow="Les voix de la radio" title="Nos participants">
        <p>Les Cheikhs et les autres participants qui font vivre la radio.</p>
      </PageHero>
      <Section>
        <h2 className="sr-only">Participants</h2>
        <ParticipantGrid participants={participants} />
      </Section>
    </>
  );
}
