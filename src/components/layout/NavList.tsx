import Link from "next/link";
import { isActivePath, mainNav } from "@/config/navigation";

type NavListProps = {
  /** Chemin courant, ou `null` si inconnu (aucun lien marqué actif). */
  pathname: string | null;
  layout: "desktop" | "mobile";
  onNavigate?: () => void;
};

/** Liste des liens du menu principal, partagée par les menus ordinateur et mobile. */
export function NavList({ pathname, layout, onNavigate }: NavListProps) {
  const desktop = layout === "desktop";
  return (
    <ul className={desktop ? "flex items-center gap-1" : "flex flex-col gap-1"}>
      {mainNav.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={
                desktop
                  ? `relative inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium transition-colors after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-brand-green after:transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-frame ${active ? "text-brand-blue after:opacity-100" : "text-brand-ink/75 after:opacity-0 hover:text-brand-blue"}`
                  : `flex min-h-12 items-center rounded-xl px-4 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-frame ${active ? "bg-brand-blue/5 text-brand-blue" : "text-brand-ink/80 hover:bg-brand-blue/5 hover:text-brand-blue"}`
              }
            >
              {!desktop && (
                <span
                  aria-hidden="true"
                  className={`mr-3 h-5 w-1 rounded-full ${active ? "bg-brand-green" : "bg-transparent"}`}
                />
              )}
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
