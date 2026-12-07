import type { ParticipantWithAppearances } from "@/lib/data/queries";
import { ParticipantGrid } from "@/components/intervenants/ParticipantGrid";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

/** Liste des intervenants (site public et aperçu). */
export function IntervenantsView({ participants, intro }: { participants: ParticipantWithAppearances[]; intro: string }) {
  return (
    <>
      <PageHero eyebrow="Les voix de la radio" title="Nos intervenants">
        <p>{intro}</p>
      </PageHero>
      <Section>
        <h2 className="sr-only">Intervenants</h2>
        <ParticipantGrid participants={participants} />
      </Section>
    </>
  );
}
