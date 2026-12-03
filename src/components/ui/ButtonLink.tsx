import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

type Variant = "primary" | "support" | "outline" | "light" | "outlineLight";

const variants: Record<Variant, string> = {
  primary: "bg-brand-blue text-white hover:bg-brand-frame",
  support: "bg-brand-red text-white hover:bg-brand-red/90",
  outline:
    "border border-brand-blue/25 text-brand-blue hover:border-brand-blue hover:bg-brand-blue/5",
  light: "bg-white text-brand-blue hover:bg-white/90",
  outlineLight: "border border-white/40 text-white hover:border-white hover:bg-white/10",
};

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  icon?: IconName;
  iconPosition?: "start" | "end";
  className?: string;
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  icon,
  iconPosition = "end",
  className = "",
}: ButtonLinkProps) {
  const iconEl = icon ? <Icon name={icon} className="size-4.5 shrink-0" /> : null;
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-frame ${variants[variant]} ${className}`}
    >
      {iconPosition === "start" && iconEl}
      <span>{children}</span>
      {iconPosition === "end" && iconEl}
    </Link>
  );
}
