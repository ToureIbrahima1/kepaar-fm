import type { ReactNode } from "react";
import type { Metadata } from "next";
import { site } from "@/config/site";
import { placeholders } from "@/content/placeholders";
import { presentation } from "@/content/presentation";
import { PageHero } from "@/components/ui/PageHero";
import { Provisional } from "@/components/ui/Provisional";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "À propos",
  description: `${presentation.intro} ${site.frequency}, ${site.tagline}.`,
};

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="À propos" title={site.name}>
        <p>
          {site.frequency} · {site.location.city}, {site.location.country}
        </p>
        <p className="mt-1 italic">{site.tagline}</p>
      </PageHero>
      <Section>
        <div className="grid max-w-3xl gap-14">
          <Block id="presentation" title={`Présentation de ${site.name}`}>
            <div className="space-y-5 text-lg leading-relaxed text-brand-ink/85">
              {presentation.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </Block>
          <Block id="histoire" title="Notre histoire">
            <Provisional className="text-base leading-relaxed">
              <p>{placeholders.history}</p>
            </Provisional>
          </Block>
        </div>
      </Section>
    </>
  );
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="flex items-center gap-3 text-2xl font-bold text-brand-blue sm:text-3xl">
        <span className="h-7 w-1 rounded-full bg-brand-green" aria-hidden="true" />
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}
