import { site } from "@/config/site";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Container } from "@/components/ui/Container";

/** Barres d'égaliseur statiques, purement décoratives (hauteurs en %). */
const BARS = [30, 55, 80, 45, 95, 60, 35, 70, 50, 85, 40, 65, 25, 75, 55];

/** Bandeau d'accueil. `intro` : accroche modifiable dans l'administration (Textes du site). */
export function HeroSection({ intro }: { intro: string }) {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-brand-blue text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-brand-frame/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -left-24 size-80 rounded-full bg-brand-green/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 flex h-24 items-end justify-center gap-1.5 opacity-[0.12] sm:gap-2.5"
      >
        {BARS.map((height, i) => (
          <span key={i} className="w-2 rounded-t-full bg-white sm:w-3" style={{ height: `${height}%` }} />
        ))}
      </div>

      <Container className="relative grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.15fr_1fr] lg:py-28">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold ring-1 ring-white/20">
            <span className="size-2 rounded-full bg-brand-green" aria-hidden="true" />
            {site.frequency}
            <span className="text-white/50" aria-hidden="true">·</span>
            <span className="font-medium text-white/85">
              {site.location.city}, {site.location.country}
            </span>
          </p>

          <h1 id="hero-title" className="mt-6 text-5xl font-bold tracking-tight sm:text-6xl">
            {site.name}
          </h1>
          <p className="mt-4 flex items-center gap-3 text-xl font-medium text-white/90 sm:text-2xl">
            <span className="h-1 w-10 rounded-full bg-brand-green" aria-hidden="true" />
            {site.tagline}
          </p>

          <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/85">{intro}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/emissions" variant="light" icon="arrowRight">
              Découvrir nos émissions
            </ButtonLink>
            <ButtonLink href="/archives" variant="outlineLight">
              Archives audio
            </ButtonLink>
          </div>
        </div>

        <div className="hidden justify-center lg:flex">
          <div className="rounded-3xl bg-white p-5 shadow-2xl shadow-brand-ink/30">
            <BrandLogo className="h-auto w-full max-w-md" sizes="448px" />
          </div>
        </div>
      </Container>
    </section>
  );
}
