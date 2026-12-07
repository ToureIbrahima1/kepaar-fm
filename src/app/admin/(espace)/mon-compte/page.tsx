import type { Metadata } from "next";
import { requireUser } from "@/lib/admin/auth";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/admin/permissions";
import { ChangePasswordForm } from "@/components/admin/AccountForms";
import { Card, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Mon compte" };

export default async function MyAccountPage() {
  const user = await requireUser();
  return (
    <>
      <PageTitle title="Mon compte" description={`${user.email} · ${ROLE_LABELS[user.role]} : ${ROLE_DESCRIPTIONS[user.role]}`} />
      <Card title="Changer mon mot de passe" description="Toutes vos autres sessions ouvertes seront fermées.">
        <ChangePasswordForm />
      </Card>
    </>
  );
}
