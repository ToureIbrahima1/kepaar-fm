import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

type EmptyStateProps = {
  icon: IconName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
};

/** État vide sobre : contenu pas encore disponible, sans donnée inventée. */
export function EmptyState({ icon, title, children, action, className = "" }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center rounded-2xl border border-dashed border-brand-blue/20 bg-white px-6 py-12 text-center sm:px-10 ${className}`}
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-green/10 text-brand-green">
        <Icon name={icon} className="size-7" />
      </span>
      <p className="mt-5 text-lg font-semibold text-brand-blue">{title}</p>
      {children && (
        <div className="mt-2 max-w-md text-sm leading-relaxed text-brand-ink/70 sm:text-base">
          {children}
        </div>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
