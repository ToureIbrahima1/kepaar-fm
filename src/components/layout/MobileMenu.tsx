"use client";

import { useEffect, useRef, useState } from "react";
import { supportLink } from "@/config/navigation";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Icon } from "@/components/ui/Icon";
import { NavList } from "./NavList";

const PANEL_ID = "menu-mobile";
/** Doit correspondre au point de rupture où le menu ordinateur apparaît (lg). */
const DESKTOP_QUERY = "(min-width: 64rem)";

/**
 * Menu compact (tablette et téléphone) : bouton d'ouverture/fermeture et
 * panneau déroulant. Accessible au clavier : Échap ferme le menu et rend
 * le focus au bouton ; le menu se ferme aussi après navigation.
 */
export function MobileMenu({ pathname }: { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Fermer le menu quand la page change.
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onDesktop);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex size-11 items-center justify-center rounded-full text-brand-blue transition-colors hover:bg-brand-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-frame"
      >
        <Icon name={open ? "close" : "menu"} className="size-6" />
      </button>

      {open && (
        <>
          <div
            aria-hidden="true"
            onClick={close}
            className="fixed inset-0 top-[var(--header-height)] z-40 bg-brand-ink/30"
          />
          <nav
            id={PANEL_ID}
            aria-label="Menu principal"
            className="absolute inset-x-0 top-full z-50 max-h-[calc(100dvh-var(--header-height))] overflow-y-auto border-t border-brand-blue/10 bg-white shadow-lg"
          >
            <div className="mx-auto w-full max-w-6xl px-5 py-4 sm:px-8">
              <NavList pathname={pathname} layout="mobile" onNavigate={close} />
              <div className="mt-4 border-t border-brand-blue/10 pt-4">
                <ButtonLink
                  href={supportLink.href}
                  variant="support"
                  icon="heart"
                  iconPosition="start"
                  className="w-full"
                >
                  {supportLink.label}
                </ButtonLink>
              </div>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
