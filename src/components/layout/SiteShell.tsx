import type { ReactNode } from "react";
import type { Queries } from "@/lib/data/queries";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Habillage du site public : lien d'évitement, en-tête, contenu, pied de page. */
export function SiteShell({ children, queries }: { children: ReactNode; queries?: Queries }) {
  return (
    <>
      <a
        href="#contenu"
        className="sr-only z-[60] rounded-full bg-brand-blue px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Aller au contenu
      </a>
      <SiteHeader />
      <main id="contenu" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter queries={queries} />
    </>
  );
}
