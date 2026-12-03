import Link from "next/link";
import { site } from "@/config/site";
import { mainNav, supportLink } from "@/config/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Container } from "@/components/ui/Container";

export function SiteFooter() {
  const { address, phone, email } = site.contact;
  const hasContact = Boolean(address || phone || email);

  return (
    <footer className="bg-brand-blue text-white">
      <div className="h-1 bg-brand-green" aria-hidden="true" />
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link
            href="/"
            className="inline-block rounded-xl bg-white p-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <BrandLogo className="h-16 w-auto" sizes="112px" />
          </Link>
          <p className="mt-5 text-lg font-bold">{site.name}</p>
          <p className="text-sm font-semibold text-white/80">{site.frequency}</p>
          <p className="text-sm text-white/70">
            {site.location.city}, {site.location.country}
          </p>
          <p className="mt-2 text-sm text-white/70">{site.tagline}</p>
        </div>

        <nav aria-label="Pages principales">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white/60">Navigation</h2>
          <ul className="mt-4 space-y-2.5">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-white/85 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white/60">Contact</h2>
          {hasContact ? (
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              {address && <li>{address}</li>}
              {phone && <li>{phone}</li>}
              {email && <li>{email}</li>}
            </ul>
          ) : (
            <p className="mt-4 text-sm italic text-white/60">
              Coordonnées officielles à venir.
            </p>
          )}
          <Link
            href="/contact"
            className="mt-4 inline-block text-sm font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Page contact
          </Link>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white/60">Soutien</h2>
          <p className="mt-4 text-sm leading-relaxed text-white/80">
            {site.name} repose sur le soutien de sa communauté.
          </p>
          <ButtonLink
            href={supportLink.href}
            variant="support"
            icon="heart"
            iconPosition="start"
            className="mt-5"
          >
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
