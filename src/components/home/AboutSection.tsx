import { site } from "@/config/site";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Présentation officielle de la radio (texte fourni par la radio, modifiable dans l'administration). */
export function AboutSection({ paragraphs }: { paragraphs: string[] }) {
  return (
    <Section id="a-propos" labelledBy="about-title">
      <div className="max-w-3xl">
        <SectionHeading id="about-title" eyebrow="À propos" title={`Présentation de ${site.name}`}>
          <div className="space-y-4">
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <ButtonLink href="/a-propos" variant="outline" icon="arrowRight" className="mt-8">
            En savoir plus
          </ButtonLink>
        </SectionHeading>
      </div>
    </Section>
  );
}
