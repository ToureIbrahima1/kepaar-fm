import type { EmissionWithLineup } from "@/lib/data/queries";
import { EmissionFeature } from "@/components/emissions/EmissionFeature";
import { EmissionGrid } from "@/components/emissions/EmissionGrid";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

/** Liste des émissions (site public et aperçu). */
export function EmissionsView({ emissions, intro }: { emissions: EmissionWithLineup[]; intro: string }) {
  return (
    <>
      <PageHero eyebrow="Programmes" title="Nos émissions">
        <p>{intro}</p>
      </PageHero>
      <Section>
        {emissions.length > 0 ? (
          <div className="grid gap-10">
            {emissions.map((emission, index) => (
              <EmissionFeature key={emission.id} emission={emission} index={index} />
            ))}
          </div>
        ) : (
          <>
            <h2 className="sr-only">Émissions</h2>
            <EmissionGrid emissions={emissions} />
          </>
        )}
      </Section>
    </>
  );
}
