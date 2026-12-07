import type { ReactNode } from "react";
import { Container } from "./Container";

type SectionProps = {
  children: ReactNode;
  id?: string;
  labelledBy?: string;
  tone?: "white" | "tint";
  className?: string;
};

/** Bloc vertical standard (espacements cohérents, fond blanc ou teinté). */
export function Section({ children, id, labelledBy, tone = "white", className = "" }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`py-16 sm:py-24 ${tone === "tint" ? "bg-brand-blue/[0.03]" : "bg-white"} ${className}`}
    >
      <Container>{children}</Container>
    </section>
  );
}
