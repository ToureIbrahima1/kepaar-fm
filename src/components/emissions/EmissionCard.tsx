import Link from "next/link";
import type { Emission } from "@/lib/domain/types";
import { Icon } from "@/components/ui/Icon";
import { MediaImage } from "@/components/ui/MediaImage";

/** Carte d'émission : couverture, titre, description, lien vers sa page. */
export function EmissionCard({ emission }: { emission: Emission }) {
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-brand-blue/10 bg-white shadow-sm transition-shadow hover:shadow-md">
      <MediaImage
        image={emission.cover}
        fallbackIcon="mic"
        sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
        className="aspect-[16/10]"
        imageClassName="transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-brand-blue">
          <Link
            href={`/emissions/${emission.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {emission.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-brand-ink/70">
          {emission.description}
        </p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-brand-green">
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
