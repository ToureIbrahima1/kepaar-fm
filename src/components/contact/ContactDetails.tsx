import type { ReactNode } from "react";
import type { PublicContact } from "@/lib/domain/contact";
import { Icon, type IconName } from "@/components/ui/Icon";

type Row = { key: string; icon: IconName; label: string; value: string; href?: string; external?: boolean };

/** Lignes de coordonnées réellement renseignées (aucune valeur inventée, rien « à venir »). */
export function contactRows(contact: PublicContact): Row[] {
  const rows: (Row | null)[] = [
    contact.phone && { key: "phone", icon: "phone", label: "Téléphone", value: contact.phone.label, href: contact.phone.href },
    contact.whatsapp && {
      key: "whatsapp",
      icon: "message",
      label: "WhatsApp",
      value: contact.whatsapp.label,
      href: contact.whatsapp.href,
      external: true,
    },
    contact.email && { key: "email", icon: "mail", label: "E-mail", value: contact.email.label, href: contact.email.href },
    contact.facebook && {
      key: "facebook",
      icon: "share",
      label: "Facebook",
      value: "Page Facebook de la radio",
      href: contact.facebook.href,
      external: true,
    },
    contact.telegram && {
      key: "telegram",
      icon: "send",
      label: "Telegram",
      value: contact.telegram.href.replace(/^https:\/\//, ""),
      href: contact.telegram.href,
      external: true,
    },
    contact.address ? { key: "address", icon: "mapPin", label: "Adresse", value: contact.address } : null,
  ];
  return rows.filter((r): r is Row => Boolean(r));
}

type ContactDetailsProps = {
  contact: PublicContact;
  tone?: "light" | "dark";
  /** `stack` : une colonne (colonne latérale étroite). */
  layout?: "grid" | "stack";
};

/** Coordonnées officielles, chacune avec un lien direct (appel, WhatsApp, e-mail, réseaux). */
export function ContactDetails({ contact, tone = "light", layout = "grid" }: ContactDetailsProps) {
  const dark = tone === "dark";
  const rows = contactRows(contact);
  if (rows.length === 0) return null;
  return (
    <dl className={`grid gap-4 ${layout === "grid" ? "sm:grid-cols-2" : ""}`}>
      {rows.map((row) => (
        <Item key={row.key} icon={row.icon} label={row.label} dark={dark}>
          {row.href ? (
            <a
              href={row.href}
              className="font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-frame"
              {...(row.external ? { rel: "noopener noreferrer", target: "_blank" } : {})}
            >
              {row.value}
              {row.external && <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>}
            </a>
          ) : (
            row.value
          )}
        </Item>
      ))}
    </dl>
  );
}

function Item({ icon, label, dark, children }: { icon: IconName; label: string; dark: boolean; children: ReactNode }) {
  return (
    <div className={`flex gap-4 rounded-2xl border p-5 ${dark ? "border-white/15 bg-white/5" : "border-brand-blue/10 bg-white"}`}>
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${dark ? "bg-white/10 text-white" : "bg-brand-blue/5 text-brand-blue"}`}
      >
        <Icon name={icon} className="size-5" />
      </span>
      <div className="min-w-0">
        <dt className={`text-sm font-semibold ${dark ? "text-white" : "text-brand-blue"}`}>{label}</dt>
        <dd className={`mt-1 break-words text-sm ${dark ? "text-white/80" : "text-brand-ink/75"}`}>{children}</dd>
      </div>
    </div>
  );
}
