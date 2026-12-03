import type { Metadata } from "next";
import { site } from "@/config/site";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: `Soutenir ${site.name}`,
  description: `${site.name} repose sur le soutien de sa communauté.`,
};

export default function SupportPage() {
  return (
    <>
      <PageHero eyebrow="Soutien" title={`Soutenir ${site.name}`}>
        <p>
          {site.name} est une radio communautaire : elle repose sur le soutien de sa
          communauté.
        </p>
      </PageHero>
      <Section>
        <h2 className="sr-only">Moyens de soutien</h2>
        <EmptyState icon="heart" title="Les moyens de soutien seront bientôt disponibles">
          Cette page présentera prochainement les différentes façons de soutenir la radio.
          Aucun paiement n’est possible pour le moment.
        </EmptyState>
      </Section>
    </>
  );
}
