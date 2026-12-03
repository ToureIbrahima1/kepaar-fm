import type { ReactNode } from "react";

type SectionHeadingProps = {
  id?: string;
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  align?: "start" | "center";
  as?: "h1" | "h2";
};

/** Sur-titre vert + titre bleu + introduction : en-tête de section commun. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  children,
  align = "start",
  as: Heading = "h2",
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div className={`max-w-2xl ${centered ? "mx-auto text-center" : ""}`}>
      {eyebrow && (
        <p
          className={`flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-brand-green ${centered ? "justify-center" : ""}`}
        >
          <span className="h-0.5 w-6 rounded-full bg-brand-green" aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      <Heading
        id={id}
        className="mt-3 text-3xl font-bold tracking-tight text-brand-blue sm:text-4xl"
      >
        {title}
      </Heading>
      {children && (
        <div className="mt-4 text-base leading-relaxed text-brand-ink/75 sm:text-lg">
          {children}
        </div>
      )}
    </div>
  );
}
