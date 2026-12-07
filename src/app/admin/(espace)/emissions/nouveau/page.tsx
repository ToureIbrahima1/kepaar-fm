import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { adminList, entryTitle } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import type { IntervenantData } from "@/lib/data/entities";
import { EmissionForm } from "@/components/admin/EntryForms";
import { Card, Denied, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Nouvelle émission" };

export default async function NewEmissionPage() {
  const { user, allowed } = await userWith("emission", "brouillon");
  if (!allowed) return <Denied />;
  const participants = await adminList<IntervenantData>("intervenant");
  return (
    <>
      <PageTitle title="Nouvelle émission" description="Les champs facultatifs peuvent rester vides : rien n’est inventé à leur place sur le site." />
      <Card>
        <EmissionForm participants={participants.map((p) => ({ id: p.id, label: entryTitle("intervenant", p.working) }))} canPublish={can(user.role, "emission", "publier")} />
      </Card>
    </>
  );
}
