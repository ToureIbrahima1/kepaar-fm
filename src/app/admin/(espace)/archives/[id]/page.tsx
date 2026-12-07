import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { userWith } from "@/lib/admin/auth";
import { adminGet } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import { recordingOptions } from "@/lib/admin/recording-options";
import type { RecordingData } from "@/lib/data/entities";
import { RecordingForm } from "@/components/admin/EntryForms";
import { EntryActions } from "@/components/admin/EntryActions";
import { EntryStatus } from "@/components/admin/EntryPage";
import { Card, Denied, Notice, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Modifier un enregistrement" };

export default async function EditRecordingPage({ params, searchParams }: PageProps<"/admin/archives/[id]">) {
  const { user, allowed } = await userWith("enregistrement", "lire");
  if (!allowed) return <Denied />;
  const { id } = await params;
  const entry = await adminGet<RecordingData>("enregistrement", id);
  if (!entry) notFound();
  const options = await recordingOptions();
  const canPublish = can(user.role, "enregistrement", "publier");
  const { enregistre: saved, abandonne } = await searchParams;
  return (
    <>
      <PageTitle title={entry.working.title} />
      {abandonne && <div className="mb-6"><Notice tone="success">Modifications abandonnées : le formulaire affiche de nouveau la version publiée.</Notice></div>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-2 xl:order-1">
          <Card title="Enregistrement">
            {can(user.role, "enregistrement", "brouillon") ? <RecordingForm key={String(abandonne ?? "")} id={entry.id} values={entry.working} {...options} canPublish={canPublish} /> : <p className="text-sm text-slate-600">Lecture seule.</p>}
          </Card>
        </div>
        <div className="order-1 xl:order-2">
          <EntryStatus
            entry={entry}
            saved={typeof saved === "string" ? saved : undefined}
            publicPath="/archives"
            previewPath="/admin/apercu/archives"
            actions={<EntryActions key={entry.updatedAt + entry.state} type="enregistrement" id={entry.id} state={entry.state} canPublish={canPublish} canDelete={can(user.role, "enregistrement", "supprimer")} label={entry.working.title} />}
          />
        </div>
      </div>
    </>
  );
}
