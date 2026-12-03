import type { ReactNode } from "react";
import { SiteShell } from "@/components/layout/SiteShell";

/** Toutes les pages publiques partagent l'en-tête et le pied de page du site. */
export default function PublicSiteLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
