import type { Metadata } from "next";
import { site } from "@/config/site";
import { ContactDetails } from "@/components/contact/ContactDetails";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Contact",
  description: `Coordonnées de ${site.name}, ${site.frequency}.`,
};

export default function ContactPage() {
  return (
    <>
      <PageHero eyebrow="Contact" title="Nous contacter">
        <p>Les coordonnées officielles de la radio seront publiées ici prochainement.</p>
      </PageHero>
      <Section>
        <h2 className="sr-only">Coordonnées</h2>
        <div className="max-w-4xl">
          <ContactDetails />
        </div>
      </Section>
    </>
  );
}
