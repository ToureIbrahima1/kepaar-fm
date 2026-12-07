import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { userWith } from "@/lib/admin/auth";
import { adminGet, adminList, entryTitle } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import type { EmissionData, IntervenantData } from "@/lib/data/entities";
import { EmissionForm } from "@/components/admin/EntryForms";
import { EntryActions } from "@/components/admin/EntryActions";
import { EntryStatus } from "@/components/admin/EntryPage";
import { Card, Denied, Notice, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Modifier une émission" };

export default async function EditEmissionPage({ params, searchParams }: PageProps<"/admin/emissions/[id]">) {
  const { user, allowed } = await userWith("emission", "lire");
  if (!allowed) return <Denied />;
  const { id } = await params;
  const entry = await adminGet<EmissionData>("emission", id);
  if (!entry) notFound();
  const participants = await adminList<IntervenantData>("intervenant");
  const canEdit = can(user.role, "emission", "brouillon");
  const canPublish = can(user.role, "emission", "publier");
  const { enregistre: saved, abandonne } = await searchParams;
  return (
    <>
      <PageTitle title={entry.working.title} description={<>Adresse publique : <code>/emissions/{entry.slug}</code> (fixée à la création).</>} />
      {abandonne && <div className="mb-6"><Notice tone="success">Modifications abandonnées : le formulaire affiche de nouveau la version publiée.</Notice></div>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-2 xl:order-1">
          <Card title="Contenu">
            {canEdit ? (
              <EmissionForm
                key={String(abandonne ?? "")}
                id={entry.id}
                values={entry.working}
                participants={participants.map((p) => ({ id: p.id, label: entryTitle("intervenant", p.working) }))}
                canPublish={canPublish}
              />
            ) : (
              <p className="text-sm text-slate-600">Lecture seule.</p>
            )}
          </Card>
        </div>
        <div className="order-1 xl:order-2">
          <EntryStatus
            entry={entry}
            saved={typeof saved === "string" ? saved : undefined}
            publicPath={`/emissions/${entry.slug}`}
            previewPath={`/admin/apercu/emissions/${entry.slug}`}
            actions={<EntryActions key={entry.updatedAt + entry.state} type="emission" id={entry.id} state={entry.state} canPublish={canPublish} canDelete={can(user.role, "emission", "supprimer")} label={entry.working.title} />}
          />
        </div>
      </div>
    </>
  );
}
