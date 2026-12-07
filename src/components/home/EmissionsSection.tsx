import type { EmissionWithLineup } from "@/lib/data/queries";
import { EmissionGrid } from "@/components/emissions/EmissionGrid";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Section centrale de l'accueil : les émissions publiées. */
export function EmissionsSection({ emissions, intro }: { emissions: EmissionWithLineup[]; intro: string }) {
  const hasEmissions = emissions.length > 0;
  return (
    <Section id="emissions" labelledBy="emissions-title">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading id="emissions-title" eyebrow="Programmes" title="Nos émissions">
          <p>{intro}</p>
        </SectionHeading>
        {hasEmissions && (
          <ButtonLink href="/emissions" variant="outline" icon="arrowRight" className="shrink-0 self-start sm:self-auto">
            Toutes les émissions
          </ButtonLink>
        )}
      </div>
      <div className="mt-12">
        <EmissionGrid emissions={emissions.slice(0, 6)} />
      </div>
    </Section>
  );
}
