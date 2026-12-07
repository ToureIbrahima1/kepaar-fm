import type { Metadata } from "next";
import Link from "next/link";
import { userWith } from "@/lib/admin/auth";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLES } from "@/lib/admin/permissions";
import { listUsers } from "@/lib/admin/users";
import { CreateUserForm } from "@/components/admin/AccountForms";
import { Card, Denied, Notice, PageTitle, formatDateTime } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Comptes" };

export default async function AccountsPage({ searchParams }: PageProps<"/admin/comptes">) {
  const { allowed } = await userWith("comptes", "lire");
  if (!allowed) return <Denied />;
  const users = await listUsers();
  return (
    <>
      <PageTitle title="Comptes et rôles" description="Chaque membre de l’équipe a son propre compte. Les droits dépendent du rôle et sont vérifiés par le serveur à chaque opération." />
      {(await searchParams).supprime === "1" && <div className="mb-4"><Notice tone="success">Compte supprimé.</Notice></div>}
      <div className="space-y-6">
        <Card title="Comptes existants">
          <ul className="divide-y divide-slate-100">
            {users.map((u) => (
              <li key={u.id}>
                <Link href={`/admin/comptes/${u.id}`} className="flex flex-col gap-1 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:px-2">
                  <span>
                    <span className="block font-semibold text-brand-blue">{u.displayName}</span>
                    <span className="block text-sm text-slate-600">{u.email}</span>
                  </span>
                  <span className="text-sm text-slate-600">
                    {ROLE_LABELS[u.role]}
                    {!u.active && " · désactivé"}
                    {!u.hasPassword && " · invitation en attente"}
                    {u.lastLoginAt && ` · dernière connexion ${formatDateTime(u.lastLoginAt)}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Créer un compte">
          <CreateUserForm />
        </Card>
        <Card title="Rôles">
          <dl className="space-y-3 text-sm">
            {ROLES.map((r) => (
              <div key={r}>
                <dt className="font-semibold text-slate-800">{ROLE_LABELS[r]}</dt>
                <dd className="text-slate-600">{ROLE_DESCRIPTIONS[r]}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </>
  );
}
