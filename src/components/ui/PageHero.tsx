import type { ReactNode } from "react";
import { Container } from "./Container";

type PageHeroProps = {
  eyebrow: string;
  title: string;
  children?: ReactNode;
};

/** Bandeau d'en-tête des pages intérieures. */
export function PageHero({ eyebrow, title, children }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-brand-blue text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-brand-frame/40 blur-3xl"
      />
      <Container className="relative py-14 sm:py-20">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-white/75">
          <span className="h-0.5 w-6 rounded-full bg-brand-green" aria-hidden="true" />
          {eyebrow}
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        {children && (
          <div className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            {children}
          </div>
        )}
      </Container>
    </section>
  );
}
