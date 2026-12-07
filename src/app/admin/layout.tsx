import type { Metadata } from "next";
import type { ReactNode } from "react";
import { site } from "@/config/site";

/** Administration : jamais indexée, jamais mise en cache (voir aussi les en-têtes dans next.config.ts). */
export const metadata: Metadata = {
  title: { default: "Administration", template: `%s · Administration ${site.name}` },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <div className="flex min-h-full flex-1 flex-col bg-slate-50 text-slate-900">{children}</div>;
}
