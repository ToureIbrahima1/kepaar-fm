import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { adminSetting } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import { initialTexts } from "@/content/textes";
import { TextsForm } from "@/components/admin/SettingsForms";
import { SettingStatus } from "@/components/admin/SettingStatus";
import { Card, Denied, Notice, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Textes du site" };

export default async function TextsPage({ searchParams }: PageProps<"/admin/contenus/textes">) {
  const { user, allowed } = await userWith("textes", "lire");
  if (!allowed) return <Denied />;
  const { working, record, state } = await adminSetting("textes", initialTexts);
  const canPublish = can(user.role, "textes", "publier");
  const abandonne = (await searchParams).abandonne;
  return (
    <>
      <PageTitle title="Textes du site" description="Présentation de la radio, textes de la page d’accueil et introductions des rubriques." />
      {abandonne && <div className="mb-6"><Notice tone="success">Modifications abandonnées : le formulaire affiche de nouveau la version publiée.</Notice></div>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-2 xl:order-1">
          <Card>{can(user.role, "textes", "brouillon") ? <TextsForm key={String(abandonne ?? "")} values={working} canPublish={canPublish} /> : <p className="text-sm text-slate-600">Lecture seule.</p>}</Card>
        </div>
        <div className="order-1 xl:order-2">
          <SettingStatus settingKey="textes" state={state} updatedAt={record?.updatedAt} publishedAt={record?.publishedAt} previewPath="/admin/apercu" publicPath="/" canPublish={canPublish} />
        </div>
      </div>
    </>
  );
}
