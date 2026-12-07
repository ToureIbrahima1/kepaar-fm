import { site } from "@/config/site";
import type { SupportData } from "@/lib/data/views";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

/**
 * Rubrique « Soutenir » : texte officiel, numéros de dons et marche à suivre pour un
 * transfert manuel. Le site ne traite aucun paiement et n'enregistre aucun don.
 */
export function SupportView({ data }: { data: SupportData }) {
  const { support, hasContact } = data;
  return (
    <>
      <PageHero eyebrow="Soutien" title={`Soutenir ${site.name}`}>
        {support.introduction && <p>{support.introduction}</p>}
      </PageHero>

      <Section labelledBy="numeros-title">
        {support.message && (
          <p className="max-w-3xl text-xl font-semibold leading-relaxed text-brand-blue sm:text-2xl">{support.message}</p>
        )}
        {support.numbers.length > 0 && (
          <>
            <h2 id="numeros-title" className="mt-10 text-2xl font-bold tracking-tight text-brand-blue">
              Numéros de dons
            </h2>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2">
              {support.numbers.map((n) => (
                <li key={n.number} className="flex gap-4 rounded-2xl border border-brand-blue/10 bg-white p-5 shadow-sm sm:p-6">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-green/10 text-brand-green">
                    <Icon name="phone" className="size-5" />
                  </span>
                  <div>
                    <p className="text-2xl font-bold tabular-nums tracking-wide text-brand-blue">{n.number}</p>
                    <p className="mt-1 text-sm text-brand-ink/75">{n.operators}</p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      {support.instructions.length > 0 && (
        <Section labelledBy="comment-title" tone="tint">
          <SectionHeading id="comment-title" eyebrow="Comment donner" title="Faire un don par transfert" />
          <ol className="mt-8 max-w-3xl space-y-5">
            {support.instructions.map((step, index) => (
              <li key={index} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-green/10 text-sm font-bold text-brand-green">
                  {index + 1}
                </span>
                <p className="pt-1.5 leading-relaxed text-brand-ink/85">{step}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 flex max-w-3xl gap-3 rounded-2xl border border-brand-frame/20 bg-white p-5 text-sm leading-relaxed text-brand-ink/80">
            <Icon name="info" className="mt-0.5 size-5 shrink-0 text-brand-frame" />
            Le don se fait directement depuis votre application Wave ou Orange Money : ce site ne traite aucun paiement.
          </p>
        </Section>
      )}

      {support.privacy && (
        <Section labelledBy="confidentialite-title">
          <div className="flex flex-col gap-4 rounded-3xl border border-brand-green/25 bg-white p-6 sm:flex-row sm:p-8">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-green/10 text-brand-green">
              <Icon name="lock" className="size-5" />
            </span>
            <div>
              <h2 id="confidentialite-title" className="text-xl font-bold text-brand-blue">Confidentialité</h2>
              <p className="mt-2 text-sm leading-relaxed text-brand-ink/80 sm:text-base">{support.privacy}</p>
            </div>
          </div>
          {hasContact && (
            <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-brand-ink/75">Une question sur le soutien à la radio ?</p>
              <ButtonLink href="/contact" variant="outline" icon="arrowRight">
                Nous contacter
              </ButtonLink>
            </div>
          )}
        </Section>
      )}
    </>
  );
}
