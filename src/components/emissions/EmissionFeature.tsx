import type { EmissionWithLineup } from "@/lib/data/queries";
import { Icon } from "@/components/ui/Icon";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { LineupList } from "./LineupList";
import { PosterImage } from "./PosterImage";

/**
 * Présentation complète d'une émission dans le catalogue : affiche entière,
 * titre, intervenants (rôle + lien vers leur profil), accès à sa page.
 */
export function EmissionFeature({ emission, index }: { emission: EmissionWithLineup; index: number }) {
  const titleId = `emission-${emission.slug}`;
  return (
    <article
      aria-labelledby={titleId}
      className="grid overflow-hidden rounded-3xl border border-brand-blue/10 bg-white shadow-sm md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
    >
      <PosterImage
        image={emission.cover}
        sizes="(min-width: 768px) 45vw, 100vw"
        preload={index === 0}
        className="border-b border-brand-blue/10 md:h-auto md:min-h-80 md:border-r md:border-b-0"
      />
      <div className="flex flex-col p-6 sm:p-8 lg:p-10">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-brand-green">
          <span className="h-0.5 w-6 rounded-full bg-brand-green" aria-hidden="true" />
          Émission
        </p>
        <h2 id={titleId} className="mt-2 text-3xl font-bold tracking-tight text-brand-blue sm:text-4xl">
          {emission.title}
        </h2>
        {emission.description && (
          <p className="mt-4 text-base leading-relaxed text-brand-ink/75">{emission.description}</p>
        )}
        {emission.schedule && (
          <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue">
            <Icon name="clock" className="size-4 text-brand-green" />
            {emission.schedule}
          </p>
        )}
        {emission.lineup.length > 0 && (
          <>
            <h3 className="mt-6 text-sm font-semibold text-brand-ink/60">Avec</h3>
            <LineupList lineup={emission.lineup} variant="profiles" className="mt-3" />
          </>
        )}
        <div className="mt-auto pt-8">
          <ButtonLink href={`/emissions/${emission.slug}`} variant="primary" icon="arrowRight">
            Page de l’émission
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
