export type NavItem = {
  href: string;
  label: string;
};

/** Menu principal, dans l'ordre d'affichage. */
export const mainNav: readonly NavItem[] = [
  { href: "/", label: "Accueil" },
  { href: "/emissions", label: "Nos émissions" },
  { href: "/intervenants", label: "Nos intervenants" },
  { href: "/archives", label: "Archives audio" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];

export const supportLink: NavItem = {
  href: "/soutenir",
  label: "Soutenir la radio",
};

/** Un lien est actif sur sa page et ses sous-pages (sauf l'accueil, exact). */
export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
