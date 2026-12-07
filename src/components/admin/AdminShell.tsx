import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/config/site";
import { logoutAction } from "@/app/admin/actions";
import { ROLE_LABELS, can, type Area } from "@/lib/admin/permissions";
import type { AdminUser } from "@/lib/admin/users";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { AdminNavLink } from "./AdminNavLink";

type NavItem = { href: string; label: string; icon: IconName; area?: Area };

const NAV: NavItem[] = [
  { href: "/admin", label: "Tableau de bord", icon: "home" },
  { href: "/admin/emissions", label: "Émissions", icon: "mic", area: "emission" },
  { href: "/admin/intervenants", label: "Intervenants", icon: "users", area: "intervenant" },
  { href: "/admin/archives", label: "Archives audio", icon: "archive", area: "enregistrement" },
  { href: "/admin/contenus/textes", label: "Textes du site", icon: "file", area: "textes" },
  { href: "/admin/contenus/contact", label: "Contact", icon: "phone", area: "contact" },
  { href: "/admin/contenus/soutien", label: "Soutenir", icon: "heart", area: "soutien" },
  { href: "/admin/comptes", label: "Comptes", icon: "shield", area: "comptes" },
  { href: "/admin/journal", label: "Journal", icon: "clock", area: "journal" },
  { href: "/admin/sauvegardes", label: "Sauvegardes", icon: "database", area: "sauvegardes" },
  { href: "/admin/mon-compte", label: "Mon compte", icon: "lock" },
];

function Nav({ user }: { user: AdminUser }) {
  const items = NAV.filter((item) => !item.area || can(user.role, item.area, "lire"));
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.href}>
          <AdminNavLink href={item.href} exact={item.href === "/admin"}>
            <Icon name={item.icon} className="size-5 shrink-0" />
            {item.label}
          </AdminNavLink>
        </li>
      ))}
    </ul>
  );
}

function Logout() {
  return (
    <form action={logoutAction}>
      <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">
        <Icon name="logout" className="size-5" />
        Se déconnecter
      </button>
    </form>
  );
}

/** Habillage de l'administration : menu latéral (ordinateur) ou menu déroulant (téléphone). */
export function AdminShell({ user, children }: { user: AdminUser; children: ReactNode }) {
  const who = (
    <p className="px-3 text-xs text-slate-500">
      {user.displayName} · {ROLE_LABELS[user.role]}
    </p>
  );
  return (
    <div className="flex min-h-full flex-1 flex-col lg:flex-row">
      <a href="#contenu-admin" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-brand-blue focus:px-4 focus:py-2 focus:text-white">
        Aller au contenu
      </a>
      {/* Téléphone */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white lg:hidden">
        <details className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-4 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <BrandLogo className="h-8 w-auto" sizes="56px" />
              <span className="text-sm font-semibold text-brand-blue">Administration</span>
            </span>
            <span className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-slate-700">
              <Icon name="menu" className="size-5 group-open:hidden" />
              <Icon name="close" className="hidden size-5 group-open:block" />
              Menu
            </span>
          </summary>
          <nav aria-label="Administration" className="max-h-[75vh] space-y-3 overflow-y-auto border-t border-slate-200 px-3 py-3">
            {who}
            <Nav user={user} />
            <Logout />
          </nav>
        </details>
      </header>
      {/* Ordinateur */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="sticky top-0 flex h-screen flex-col gap-4 overflow-y-auto p-4">
          <Link href="/admin" className="flex items-center gap-2 px-2">
            <BrandLogo className="h-10 w-auto" sizes="70px" />
            <span>
              <span className="block text-sm font-semibold text-brand-blue">{site.name}</span>
              <span className="block text-xs text-slate-500">Administration</span>
            </span>
          </Link>
          <nav aria-label="Administration" className="flex-1">
            <Nav user={user} />
          </nav>
          <div className="space-y-2 border-t border-slate-200 pt-3">
            {who}
            <a href="/" target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">
              <Icon name="eye" className="size-5" />
              Voir le site public
            </a>
            <Logout />
          </div>
        </div>
      </aside>
      <main id="contenu-admin" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
