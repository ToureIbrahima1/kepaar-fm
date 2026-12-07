import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { userWith } from "@/lib/admin/auth";
import { ROLE_LABELS } from "@/lib/admin/permissions";
import { getUser } from "@/lib/admin/users";
import { DeleteUserForm, ResetLinkForm, UpdateUserForm } from "@/components/admin/AccountForms";
import { Card, Denied, PageTitle, formatDateTime } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Compte" };

export default async function AccountPage({ params }: PageProps<"/admin/comptes/[id]">) {
  const { user: me, allowed } = await userWith("comptes", "lire");
  if (!allowed) return <Denied />;
  const { id } = await params;
  const user = await getUser(id);
  if (!user) notFound();
  return (
    <>
      <PageTitle title={user.displayName} description={`${user.email} · ${ROLE_LABELS[user.role]}`} />
      <div className="space-y-6">
        <Card title="Informations">
          <UpdateUserForm user={user} isSelf={user.id === me.id} />
          <p className="mt-4 text-xs text-slate-500">
            Créé le {formatDateTime(user.createdAt)} · dernière connexion : {formatDateTime(user.lastLoginAt)} · mot de passe {user.hasPassword ? `changé le ${formatDateTime(user.passwordChangedAt)}` : "pas encore choisi"}
          </p>
        </Card>
        <Card
          title="Récupération du compte"
          description="Si la personne a oublié son mot de passe ou n’a pas reçu son invitation, générez un nouveau lien et transmettez-le-lui par un moyen sûr (en main propre, appel, message privé)."
        >
          <ResetLinkForm userId={user.id} hasPassword={user.hasPassword} />
        </Card>
        {user.id !== me.id && (
          <Card title="Supprimer le compte" description="Pour un départ temporaire, préférez la désactivation (case « Compte actif »).">
            <DeleteUserForm userId={user.id} name={user.displayName} />
          </Card>
        )}
      </div>
    </>
  );
}
