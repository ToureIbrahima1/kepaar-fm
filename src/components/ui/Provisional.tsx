import type { ReactNode } from "react";

type ProvisionalProps = {
  children: ReactNode;
  tone?: "light" | "dark";
  className?: string;
};

/**
 * Encadre un texte provisoire pour qu'il soit immédiatement identifiable
 * (bordure pointillée + badge). Les textes eux-mêmes sont dans
 * src/content/placeholders.ts.
 */
export function Provisional({ children, tone = "light", className = "" }: ProvisionalProps) {
  const dark = tone === "dark";
  return (
    <div
      data-provisional=""
      className={`rounded-xl border border-dashed p-4 ${dark ? "border-white/35 bg-white/5" : "border-brand-frame/40 bg-brand-frame/5"} ${className}`}
    >
      <span
        className={`mb-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${dark ? "bg-white/15 text-white" : "bg-brand-frame/10 text-brand-frame"}`}
      >
        Texte provisoire
      </span>
      <div className={dark ? "text-white/85" : "text-brand-ink/75"}>{children}</div>
    </div>
  );
}
