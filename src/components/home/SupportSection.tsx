import { site } from "@/config/site";
import { supportLink } from "@/config/navigation";
import type { SupportPageData } from "@/lib/data/queries";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Icon } from "@/components/ui/Icon";
import { Section } from "@/components/ui/Section";

/** Accueil : texte officiel de soutien et numéros de dons (transfert manuel, aucun paiement sur le site). */
export function SupportSection({ support }: { support: SupportPageData }) {
  return (
    <Section id="soutenir" labelledBy="support-title" tone="tint">
      <div className="relative overflow-hidden rounded-3xl bg-brand-blue px-6 py-12 text-white sm:px-12 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-brand-frame/40 blur-3xl"
        />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
          <div className="max-w-2xl">
            <span className="flex size-12 items-center justify-center rounded-full bg-white/10 text-white">
              <Icon name="heart" className="size-6" />
            </span>
            <h2 id="support-title" className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
              Soutenir {site.name}
            </h2>
            {support.message && <p className="mt-4 text-lg font-medium leading-relaxed text-white/90">{support.message}</p>}
            {support.numbers.length > 0 && (
              <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                Par transfert Wave ou Orange Money, depuis votre application.
              </p>
            )}
          </div>
          <ButtonLink href={supportLink.href} variant="support" icon="heart" iconPosition="start" className="justify-self-start px-7 lg:justify-self-end">
            Comment faire un don
          </ButtonLink>
        </div>
      </div>
    </Section>
  );
}
