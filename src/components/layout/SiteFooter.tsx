import Link from "next/link";
import { site } from "@/config/site";
import { mainNav, supportLink } from "@/config/navigation";
import { publicQueries, type Queries } from "@/lib/data/queries";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { contactRows } from "@/components/contact/ContactDetails";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";

/** `queries` : requêtes publiées (site) ou d'aperçu (administration). */
export async function SiteFooter({ queries = publicQueries }: { queries?: Queries }) {
  const [contact, support] = await Promise.all([queries.getContact(), queries.getSupport()]);
  const rows = contactRows(contact).filter((r) => r.key !== "address");
  const linkClass =
    "underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  return (
    <footer className="bg-brand-blue text-white">
      <div className="h-1 bg-brand-green" aria-hidden="true" />
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1fr]">
        <div>
          <Link
            href="/"
            className="inline-block rounded-xl bg-white p-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <BrandLogo className="h-16 w-auto" sizes="112px" />
          </Link>
          <p className="mt-5 text-lg font-bold">{site.name}</p>
          <p className="text-sm font-semibold text-white/80">{site.frequency}</p>
          <p className="text-sm text-white/70">{contact.address ?? `${site.location.city}, ${site.location.country}`}</p>
          <p className="mt-2 text-sm text-white/70">{site.tagline}</p>
        </div>

        <nav aria-label="Pages principales">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white/60">Navigation</h2>
          <ul className="mt-4 space-y-2.5">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={`text-sm text-white/85 ${linkClass}`}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white/60">Contact</h2>
          {rows.length > 0 && (
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              {rows.map((row) => (
                <li key={row.key} className="flex items-start gap-2.5">
                  <Icon name={row.icon} className="mt-0.5 size-4 shrink-0 text-white/60" />
                  <span className="min-w-0 break-words">
                    <span className="sr-only">{row.label} : </span>
                    {row.href ? (
                      <a
                        href={row.href}
                        className={linkClass}
                        {...(row.external ? { rel: "noopener noreferrer", target: "_blank" } : {})}
                      >
                        {row.key === "whatsapp" ? `WhatsApp ${row.value}` : row.key === "facebook" ? "Facebook" : row.value}
                        {row.external && <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>}
                      </a>
                    ) : (
                      row.value
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/contact" className={`mt-4 inline-block text-sm font-semibold text-white ${linkClass}`}>
            Page contact
          </Link>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white/60">Soutien</h2>
          {support.message && <p className="mt-4 text-sm leading-relaxed text-white/80">{support.message}</p>}
          <ButtonLink href={supportLink.href} variant="support" icon="heart" iconPosition="start" className="mt-5">
            {supportLink.label}
          </ButtonLink>
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="py-5 text-center text-xs text-white/60 sm:text-left">
          {site.name} · {site.frequency} · {site.tagline}
        </Container>
      </div>
    </footer>
  );
}
