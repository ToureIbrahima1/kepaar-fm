import type { ReactNode } from "react";
import { site } from "@/config/site";
import { Icon, type IconName } from "@/components/ui/Icon";

const PENDING = "Coordonnée officielle à venir";

type Row = { icon: IconName; label: string; value: string | null; href?: string };

/**
 * Coordonnées officielles, lues dans site.contact.
 * Tant qu'une valeur est `null`, un emplacement réservé est affiché.
 */
export function ContactDetails({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { address, phone, email, socials } = site.contact;
  const rows: Row[] = [
    { icon: "mapPin", label: "Adresse", value: address },
    { icon: "phone", label: "Téléphone", value: phone, href: phone ? `tel:${phone.replace(/\s/g, "")}` : undefined },
    { icon: "mail", label: "E-mail", value: email, href: email ? `mailto:${email}` : undefined },
  ];
  const dark = tone === "dark";

  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {rows.map((row) => (
        <Item key={row.label} icon={row.icon} label={row.label} dark={dark}>
          {row.value ? (
            row.href ? <a href={row.href} className="underline-offset-4 hover:underline">{row.value}</a> : row.value
          ) : (
            <Pending dark={dark} />
          )}
        </Item>
      ))}
      <Item icon="share" label="Réseaux sociaux" dark={dark}>
        {socials.length > 0 ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {socials.map((s) => (
              <li key={s.href}>
                <a href={s.href} className="underline-offset-4 hover:underline" rel="noopener noreferrer" target="_blank">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <Pending dark={dark} />
        )}
      </Item>
    </dl>
  );
}

function Item({
  icon,
  label,
  dark,
  children,
}: {
  icon: IconName;
  label: string;
  dark: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex gap-4 rounded-2xl border p-5 ${dark ? "border-white/15 bg-white/5" : "border-brand-blue/10 bg-white"}`}
    >
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${dark ? "bg-white/10 text-white" : "bg-brand-blue/5 text-brand-blue"}`}
      >
        <Icon name={icon} className="size-5" />
      </span>
      <div>
        <dt className={`text-sm font-semibold ${dark ? "text-white" : "text-brand-blue"}`}>{label}</dt>
        <dd className={`mt-1 text-sm ${dark ? "text-white/80" : "text-brand-ink/75"}`}>{children}</dd>
      </div>
    </div>
  );
}

function Pending({ dark }: { dark: boolean }) {
  return <span className={`italic ${dark ? "text-white/60" : "text-brand-ink/50"}`}>{PENDING}</span>;
}
