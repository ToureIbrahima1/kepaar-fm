import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { adminList } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import type { EmissionData } from "@/lib/data/entities";
import { EntryList } from "@/components/admin/EntryPage";
import { Denied } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Émissions" };

export default async function AdminEmissionsPage({ searchParams }: PageProps<"/admin/emissions">) {
  const { user, allowed } = await userWith("emission", "lire");
  if (!allowed) return <Denied />;
  const entries = await adminList<EmissionData>("emission");
  const deleted = (await searchParams).supprime === "1";
  return (
    <EntryList
      title="Émissions"
      description="Créez et modifiez les émissions, leurs affiches et leurs intervenants. Une émission n’apparaît sur le site qu’une fois publiée."
      basePath="/admin/emissions"
      entries={entries}
      label={(e) => e.title}
      detail={(e) => (e.participants.length > 0 ? `${e.participants.length} intervenant${e.participants.length > 1 ? "s" : ""}` : "Aucun intervenant associé")}
      canCreate={can(user.role, "emission", "brouillon")}
      createLabel="Nouvelle émission"
      deleted={deleted}
    />
  );
}
