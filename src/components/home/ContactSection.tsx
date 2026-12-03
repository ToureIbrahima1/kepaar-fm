import { ContactDetails } from "@/components/contact/ContactDetails";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function ContactSection() {
  return (
    <Section id="contact" labelledBy="contact-title">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <SectionHeading id="contact-title" eyebrow="Contact" title="Nous contacter">
          <p>Les coordonnées officielles de la radio seront publiées ici prochainement.</p>
          <ButtonLink href="/contact" variant="outline" icon="arrowRight" className="mt-8">
            Page contact
          </ButtonLink>
        </SectionHeading>
        <ContactDetails />
      </div>
    </Section>
  );
}
