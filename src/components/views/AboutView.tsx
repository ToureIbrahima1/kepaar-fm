import { site } from "@/config/site";
import type { AboutData } from "@/lib/data/views";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";

/** Page « À propos » : présentation officielle (aucune histoire ni date inventée). */
export function AboutView({ data }: { data: AboutData }) {
  return (
    <>
      <PageHero eyebrow="À propos" title={site.name}>
        <p>
          {site.frequency} · {data.address ?? `${site.location.city}, ${site.location.country}`}
        </p>
        <p className="mt-1 italic">{site.tagline}</p>
      </PageHero>
      <Section labelledBy="presentation">
        <div className="max-w-3xl">
          <h2 id="presentation" className="flex items-center gap-3 text-2xl font-bold text-brand-blue sm:text-3xl">
            <span className="h-7 w-1 rounded-full bg-brand-green" aria-hidden="true" />
            Présentation de {site.name}
          </h2>
          <div className="mt-5 space-y-5 text-lg leading-relaxed text-brand-ink/85">
            {data.texts.presentation.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </Section>
    </>
  );
}
