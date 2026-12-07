import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { adminList, entryTitle } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import type { IntervenantData } from "@/lib/data/entities";
import { EntryList } from "@/components/admin/EntryPage";
import { Denied } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Intervenants" };

export default async function AdminIntervenantsPage({ searchParams }: PageProps<"/admin/intervenants">) {
  const { user, allowed } = await userWith("intervenant", "lire");
  if (!allowed) return <Denied />;
  const entries = (await adminList<IntervenantData>("intervenant")).sort((a, b) => a.working.name.localeCompare(b.working.name, "fr"));
  return (
    <EntryList
      title="Intervenants"
      description="Les personnes qui animent les émissions. Seul le nom est obligatoire ; la photo et la présentation sont facultatives."
      basePath="/admin/intervenants"
      entries={entries}
      label={(p) => entryTitle("intervenant", p)}
      canCreate={can(user.role, "intervenant", "brouillon")}
      createLabel="Nouvel intervenant"
      deleted={(await searchParams).supprime === "1"}
    />
  );
}
