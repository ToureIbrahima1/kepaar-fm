import type { Metadata } from "next";
import { site } from "@/config/site";
import { getPublishedEmissions } from "@/lib/data/queries";
import { EmissionGrid } from "@/components/emissions/EmissionGrid";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Nos émissions",
  description: `Le catalogue des émissions de ${site.name}.`,
};

export default async function EmissionsPage() {
  const emissions = await getPublishedEmissions();
  return (
    <>
      <PageHero eyebrow="Programmes" title="Nos émissions">
        <p>Le catalogue des émissions de la radio, chacune avec sa page dédiée.</p>
      </PageHero>
      <Section>
        <h2 className="sr-only">Catalogue</h2>
        <EmissionGrid emissions={emissions} />
      </Section>
    </>
  );
}
