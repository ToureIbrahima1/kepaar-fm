import Link from "next/link";
import type { EmissionWithLineup } from "@/lib/data/queries";
import { Icon } from "@/components/ui/Icon";
import { LineupList } from "./LineupList";
import { PosterImage } from "./PosterImage";

/** Carte d'émission : affiche entière, titre, intervenants et leur rôle, lien vers sa page. */
export function EmissionCard({ emission }: { emission: EmissionWithLineup }) {
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-brand-blue/10 bg-white shadow-sm transition-shadow hover:shadow-lg">
      <PosterImage
        image={emission.cover}
        sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
        className="border-b border-brand-blue/10"
      />
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-xl font-bold text-brand-blue">
          <Link
            href={`/emissions/${emission.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {emission.title}
          </Link>
        </h3>
        {emission.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-brand-ink/70">
            {emission.description}
          </p>
        )}
        <LineupList lineup={emission.lineup} className="mt-4" />
        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-brand-green">
          Découvrir l’émission
          <Icon name="arrowRight" className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </span>
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl ring-brand-frame group-has-[:focus-visible]:ring-2"
      />
    </article>
  );
}
