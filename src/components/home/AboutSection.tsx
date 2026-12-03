import { site } from "@/config/site";
import { placeholders } from "@/content/placeholders";
import { presentation } from "@/content/presentation";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Provisional } from "@/components/ui/Provisional";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function AboutSection() {
  return (
    <Section id="a-propos" labelledBy="about-title">
      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <SectionHeading id="about-title" eyebrow="À propos" title={`Présentation de ${site.name}`}>
          <div className="space-y-4">
            {presentation.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <ButtonLink href="/a-propos" variant="outline" icon="arrowRight" className="mt-8">
            En savoir plus
          </ButtonLink>
        </SectionHeading>

        <div className="self-start rounded-2xl border border-brand-blue/10 p-6">
          <h3 className="flex items-center gap-3 text-lg font-semibold text-brand-blue">
            <span className="h-5 w-1 rounded-full bg-brand-green" aria-hidden="true" />
            Notre histoire
          </h3>
          <Provisional className="mt-4 text-sm leading-relaxed">
            <p>{placeholders.history}</p>
          </Provisional>
        </div>
      </div>
    </Section>
  );
}
