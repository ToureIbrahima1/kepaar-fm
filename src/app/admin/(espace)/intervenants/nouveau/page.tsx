import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { can } from "@/lib/admin/permissions";
import { IntervenantForm } from "@/components/admin/EntryForms";
import { Card, Denied, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Nouvel intervenant" };

export default async function NewIntervenantPage() {
  const { user, allowed } = await userWith("intervenant", "brouillon");
  if (!allowed) return <Denied />;
  return (
    <>
      <PageTitle title="Nouvel intervenant" description="Après l’enregistrement, vous pourrez associer la personne à ses émissions, avec son rôle." />
      <Card>
        <IntervenantForm canPublish={can(user.role, "intervenant", "publier")} />
      </Card>
    </>
  );
}
