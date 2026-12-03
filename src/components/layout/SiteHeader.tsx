import Link from "next/link";
import { Suspense } from "react";
import { site } from "@/config/site";
import { supportLink } from "@/config/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { DesktopNav } from "./DesktopNav";
import { MobileMenu } from "./MobileMenu";
import { MobileNav } from "./MobileNav";
import { NavList } from "./NavList";

/**
 * En-tête fixe : logo + nom + fréquence, menu principal, bouton de soutien.
 * Les menus lisent l'URL courante ; ils sont placés dans <Suspense> pour
 * que les pages au chemin inconnu à la compilation restent prérendues
 * (exigence de Cache Components).
 */
export function SiteHeader() {
  return (
    // Fond opaque, sans backdrop-filter : un filtre ferait du header le repère
    // des éléments `fixed` du menu mobile (voile d'arrière-plan).
    <header className="sticky top-0 z-50 border-b border-brand-blue/10 bg-white">
      <div className="h-1 bg-brand-frame" aria-hidden="true" />
      <div className="relative">
        <div className="mx-auto flex h-[var(--header-bar-height)] w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-frame"
          >
            <BrandLogo preload className="h-11 w-auto sm:h-12" sizes="96px" />
            <span className="flex flex-col leading-tight lg:sr-only xl:not-sr-only">
              <span className="text-base font-bold text-brand-blue sm:text-lg">{site.name}</span>
              <span className="text-sm font-semibold text-brand-green">{site.frequency}</span>
            </span>
          </Link>

          <nav aria-label="Menu principal" className="hidden lg:block">
            <Suspense fallback={<NavList pathname={null} layout="desktop" />}>
              <DesktopNav />
            </Suspense>
          </nav>

          <div className="flex items-center gap-2">
            {/* Sur mobile, le bouton de soutien est dans le menu. */}
            <div className="hidden lg:block">
              <ButtonLink href={supportLink.href} variant="support" icon="heart" iconPosition="start">
                {supportLink.label}
              </ButtonLink>
            </div>
            <Suspense fallback={<MobileMenu pathname={null} />}>
              <MobileNav />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}
