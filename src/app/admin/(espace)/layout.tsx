import type { ReactNode } from "react";
import { requireUser } from "@/lib/admin/auth";
import { AdminShell } from "@/components/admin/AdminShell";

/** Espace protégé : la session est vérifiée côté serveur à chaque affichage. */
export default async function AdminSpaceLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <AdminShell user={user}>{children}</AdminShell>;
}
