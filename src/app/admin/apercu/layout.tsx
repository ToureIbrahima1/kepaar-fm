import type { ReactNode } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/admin/auth";
import { can } from "@/lib/admin/permissions";
import { previewQueries } from "@/lib/data/queries";
import { SiteShell } from "@/components/layout/SiteShell";
import { PlayerProvider } from "@/components/player/PlayerProvider";

/**
 * Aperçu protégé : le site tel qu'il sera après publication des brouillons.
 * Réservé aux personnes connectées (vérifié côté serveur), jamais indexé ni mis en cache.
 */
export default async function PreviewLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <div role="note" className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950">
        <span>Aperçu — brouillons compris. Cette page n’est pas visible du public.</span>
        <Link href="/admin" className="rounded-lg bg-white/70 px-3 py-1 hover:bg-white">Retour à l’administration</Link>
      </div>
      <PlayerProvider>
        <SiteShell queries={previewQueries((area) => can(user.role, area, "lire"))}>{children}</SiteShell>
      </PlayerProvider>
    </div>
  );
}
