import { site } from "@/config/site";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Icon } from "@/components/ui/Icon";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function ArchivesSection() {
  return (
    <Section id="archives" labelledBy="archives-title" tone="tint">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <SectionHeading id="archives-title" eyebrow="Réécouter" title="Découvrir les archives">
          <p>
            Les émissions de {site.name} seront progressivement mises à disposition en
            réécoute dans l’espace « Archives audio ».
          </p>
          <ButtonLink href="/archives" variant="primary" icon="arrowRight" className="mt-8">
            Accéder aux archives audio
          </ButtonLink>
        </SectionHeading>

        <div className="flex items-center gap-5 rounded-2xl border border-brand-blue/10 bg-white p-6 sm:p-8">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-blue text-white">
            <Icon name="archive" className="size-7" />
          </span>
          <div>
            <p className="font-semibold text-brand-blue">Archives en préparation</p>
            <p className="mt-1 text-sm leading-relaxed text-brand-ink/70">
              Aucun enregistrement n’est encore disponible. Les premières archives
              apparaîtront ici dès leur publication.
            </p>
          </div>
        </div>
      </div>
    </Section>
  );
}
