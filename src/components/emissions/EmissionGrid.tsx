import type { ReactNode } from "react";
import { site } from "@/config/site";
import type { Emission } from "@/lib/domain/types";
import { EmptyState } from "@/components/ui/EmptyState";
import { EmissionCard } from "./EmissionCard";

type EmissionGridProps = {
  emissions: Emission[];
  /** Action affichée sous l'état vide (facultative). */
  emptyAction?: ReactNode;
};

/** Grille de cartes, ou état vide élégant tant que le catalogue est vide. */
export function EmissionGrid({ emissions, emptyAction }: EmissionGridProps) {
  if (emissions.length === 0) {
    return (
      // Les deux couches occupent la même cellule de grille : la plus haute fixe la hauteur.
      <div className="grid">
        {/* Silhouettes de cartes, purement décoratives, pour annoncer la mise en page. */}
        <div
          aria-hidden="true"
          className="col-start-1 row-start-1 grid gap-6 opacity-60 sm:grid-cols-2 lg:grid-cols-3"
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`overflow-hidden rounded-2xl border border-brand-blue/10 bg-white ${i > 0 ? "hidden sm:block" : ""} ${i > 1 ? "sm:hidden lg:block" : ""}`}
            >
              <div className="aspect-[16/10] bg-brand-blue/[0.06]" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 rounded-full bg-brand-blue/10" />
                <div className="h-3 w-full rounded-full bg-brand-blue/[0.06]" />
                <div className="h-3 w-5/6 rounded-full bg-brand-blue/[0.06]" />
              </div>
            </div>
          ))}
        </div>
        {/* relative z-10 : l'opacité des silhouettes crée une couche qui passerait sinon au-dessus. */}
        <div className="relative z-10 col-start-1 row-start-1 flex items-center justify-center p-4">
          <EmptyState
            icon="mic"
            title="Le catalogue des émissions sera bientôt disponible"
            action={emptyAction}
            className="w-full max-w-lg border-solid shadow-lg"
          >
            Les émissions de {site.name} seront présentées ici, chacune avec sa page dédiée.
          </EmptyState>
        </div>
      </div>
    );
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {emissions.map((emission) => (
        <li key={emission.slug} className="flex">
          <EmissionCard emission={emission} />
        </li>
      ))}
    </ul>
  );
}
