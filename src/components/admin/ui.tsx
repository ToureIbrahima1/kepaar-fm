import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import type { EntryState } from "@/lib/admin/content";

/** Éléments d'interface de l'administration (sans état, utilisables partout). */

export const inputClass =
  "block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-frame focus:outline-none focus:ring-2 focus:ring-brand-frame/30 disabled:bg-slate-100 sm:text-sm";

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-blue sm:text-3xl">{title}</h1>
        {description && <div className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, description, children, className = "" }: { title?: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}>
      {title && <h2 className="text-lg font-semibold text-brand-blue">{title}</h2>}
      {description && <div className="mt-1 text-sm leading-relaxed text-slate-600">{description}</div>}
      <div className={title || description ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

const STATE_STYLE: Record<EntryState, string> = {
  brouillon: "bg-slate-100 text-slate-700 ring-slate-300",
  publie: "bg-brand-green/10 text-brand-green ring-brand-green/30",
  modifie: "bg-amber-50 text-amber-800 ring-amber-300",
};
const STATE_SHORT: Record<EntryState, string> = { brouillon: "Brouillon", publie: "Publié", modifie: "Modifications en attente" };

export function StateBadge({ state }: { state: EntryState }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${STATE_STYLE[state]}`}>{STATE_SHORT[state]}</span>;
}

export function LinkButton({ href, children, icon, variant = "primary" }: { href: string; children: ReactNode; icon?: IconName; variant?: "primary" | "secondary" }) {
  const style =
    variant === "primary"
      ? "bg-brand-blue text-white hover:bg-brand-blue/90"
      : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50";
  return (
    <Link href={href} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${style} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-frame`}>
      {icon && <Icon name={icon} className="size-4" />}
      {children}
    </Link>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "warning" | "error"; children: ReactNode }) {
  const styles = {
    info: "border-brand-frame/30 bg-brand-frame/5 text-slate-800",
    success: "border-brand-green/30 bg-brand-green/5 text-slate-800",
    warning: "border-amber-300 bg-amber-50 text-amber-950",
    error: "border-red-300 bg-red-50 text-red-900",
  }[tone];
  const icon: IconName = tone === "success" ? "check" : tone === "info" ? "info" : "alert";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${styles}`}>
      <Icon name={icon} className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Denied() {
  return (
    <Notice tone="warning">
      Vous n’avez pas accès à cette rubrique avec votre rôle. Demandez à un administrateur si vous pensez que c’est une erreur.
    </Notice>
  );
}

export function EmptyAdmin({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-600">{children}</p>;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Dakar" }).format(new Date(iso));
}
