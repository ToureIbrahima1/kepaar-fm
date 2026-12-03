import { BrandLogo } from "@/components/brand/BrandLogo";
import { site } from "@/config/site";

export default function Home() {
  return (
    <>
      <div className="h-1.5 bg-brand-frame" aria-hidden="true" />

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <section className="flex w-full max-w-xl flex-col items-center text-center">
          <BrandLogo preload className="h-auto w-full max-w-[480px]" />

          <h1 className="mt-12 text-4xl font-bold tracking-tight text-brand-blue sm:text-5xl">
            {site.name}
          </h1>

          <p className="mt-3 text-2xl font-semibold text-brand-blue">
            {site.frequency}
          </p>

          <div className="mt-6 h-0.5 w-24 bg-brand-green" aria-hidden="true" />

          <p className="mt-4 text-lg text-brand-ink">{site.tagline}</p>

          <p className="mt-12 text-sm text-brand-ink/60">
            Site officiel en cours de préparation.
          </p>
        </section>
      </main>

      <footer className="border-t border-brand-ink/10 px-6 py-6 text-center text-sm text-brand-ink/60">
        {site.name} · {site.frequency} · {site.tagline}
      </footer>
    </>
  );
}
