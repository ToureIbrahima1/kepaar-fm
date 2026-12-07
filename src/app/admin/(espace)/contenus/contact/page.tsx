import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { adminSetting } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import { initialContact } from "@/content/contact";
import { ContactForm } from "@/components/admin/SettingsForms";
import { SettingStatus } from "@/components/admin/SettingStatus";
import { Card, Denied, Notice, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactSettingsPage({ searchParams }: PageProps<"/admin/contenus/contact">) {
  const { user, allowed } = await userWith("contact", "lire");
  if (!allowed) return <Denied />;
  const { working, record, state } = await adminSetting("contact", initialContact);
  const canPublish = can(user.role, "contact", "publier");
  const abandonne = (await searchParams).abandonne;
  return (
    <>
      <PageTitle title="Coordonnées de la radio" description="Affichées sur la page Contact, en bas de chaque page et sur l’accueil." />
      {abandonne && <div className="mb-6"><Notice tone="success">Modifications abandonnées : le formulaire affiche de nouveau la version publiée.</Notice></div>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-2 xl:order-1">
          <Card>{can(user.role, "contact", "brouillon") ? <ContactForm key={String(abandonne ?? "")} values={working} canPublish={canPublish} /> : <p className="text-sm text-slate-600">Lecture seule.</p>}</Card>
        </div>
        <div className="order-1 xl:order-2">
          <SettingStatus settingKey="contact" state={state} updatedAt={record?.updatedAt} publishedAt={record?.publishedAt} previewPath="/admin/apercu/contact" publicPath="/contact" canPublish={canPublish} />
        </div>
      </div>
    </>
  );
}
