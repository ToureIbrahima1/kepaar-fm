import type { ReactNode } from "react";
import { SiteShell } from "@/components/layout/SiteShell";
import { PlayerProvider } from "@/components/player/PlayerProvider";

/**
 * Pages rendues à chaque visite, à partir des données publiées mises en cache
 * (`src/lib/data/source.ts`) : une publication dans l'administration est visible
 * aussitôt, sans redéploiement, et aucune page n'est figée au moment de la construction.
 */
export const dynamic = "force-dynamic";

/**
 * Toutes les pages publiques partagent l'en-tête, le pied de page et le lecteur audio.
 * Cette mise en page est conservée pendant la navigation : le lecteur n'est donc
 * ni détruit ni réinitialisé, et la lecture continue d'une page à l'autre.
 */
export default function PublicSiteLayout({ children }: { children: ReactNode }) {
  return (
    <PlayerProvider>
      <SiteShell>{children}</SiteShell>
    </PlayerProvider>
  );
}
