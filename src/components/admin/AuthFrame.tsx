import type { ReactNode } from "react";
import { site } from "@/config/site";
import { BrandLogo } from "@/components/brand/BrandLogo";

/** Cadre des pages de connexion et de choix du mot de passe. */
export function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-12 w-auto" sizes="84px" />
          <div>
            <p className="text-sm font-semibold text-brand-blue">{site.name}</p>
            <p className="text-xs text-slate-500">Administration</p>
          </div>
        </div>
        <h1 className="mt-6 text-2xl font-bold text-brand-blue">{title}</h1>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
