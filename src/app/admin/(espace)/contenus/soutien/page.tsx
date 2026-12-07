import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { adminSetting } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import { initialSupport } from "@/content/soutien";
import { SupportForm } from "@/components/admin/SettingsForms";
import { SettingStatus } from "@/components/admin/SettingStatus";
import { Card, Denied, Notice, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Soutenir" };

export default async function SupportSettingsPage({ searchParams }: PageProps<"/admin/contenus/soutien">) {
  const { user, allowed } = await userWith("soutien", "lire");
  if (!allowed) return <Denied />;
  const { working, record, state } = await adminSetting("soutien", initialSupport);
  const canPublish = can(user.role, "soutien", "publier");
  const abandonne = (await searchParams).abandonne;
  return (
    <>
      <PageTitle title="Rubrique « Soutenir »" description="Texte et numéros de dons par transfert Wave ou Orange Money." />
      <div className="mb-6">
        <Notice>Le site affiche seulement les numéros et la marche à suivre : il ne traite aucun paiement et n’enregistre aucun don, nom ou montant.</Notice>
      </div>
      {abandonne && <div className="mb-6"><Notice tone="success">Modifications abandonnées : le formulaire affiche de nouveau la version publiée.</Notice></div>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-2 xl:order-1">
          <Card>{can(user.role, "soutien", "brouillon") ? <SupportForm key={String(abandonne ?? "")} values={working} canPublish={canPublish} /> : <p className="text-sm text-slate-600">Lecture seule.</p>}</Card>
        </div>
        <div className="order-1 xl:order-2">
          <SettingStatus settingKey="soutien" state={state} updatedAt={record?.updatedAt} publishedAt={record?.publishedAt} previewPath="/admin/apercu/soutenir" publicPath="/soutenir" canPublish={canPublish} />
        </div>
      </div>
    </>
  );
}
