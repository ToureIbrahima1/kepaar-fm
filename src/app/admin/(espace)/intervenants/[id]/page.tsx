import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { userWith } from "@/lib/admin/auth";
import { adminGet, adminList, entryTitle } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import type { EmissionData, IntervenantData } from "@/lib/data/entities";
import { IntervenantForm } from "@/components/admin/EntryForms";
import { AppearancesForm, EntryActions } from "@/components/admin/EntryActions";
import { EntryStatus } from "@/components/admin/EntryPage";
import { Card, Denied, Notice, PageTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Modifier un intervenant" };

export default async function EditIntervenantPage({ params, searchParams }: PageProps<"/admin/intervenants/[id]">) {
  const { user, allowed } = await userWith("intervenant", "lire");
  if (!allowed) return <Denied />;
  const { id } = await params;
  const entry = await adminGet<IntervenantData>("intervenant", id);
  if (!entry) notFound();
  const emissions = await adminList<EmissionData>("emission");
  const links = emissions.flatMap((e) => e.working.participants.filter((l) => l.participantId === id).map((l) => ({ emissionId: e.id, role: l.role })));
  const name = entryTitle("intervenant", entry.working);
  const canPublish = can(user.role, "intervenant", "publier");
  const { enregistre: saved, abandonne } = await searchParams;
  return (
    <>
      <PageTitle title={name} description={<>Adresse publique : <code>/intervenants/{entry.slug}</code> (fixée à la création).</>} />
      {abandonne && <div className="mb-6"><Notice tone="success">Modifications abandonnées : le formulaire affiche de nouveau la version publiée.</Notice></div>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-2 space-y-6 xl:order-1">
          <Card title="Profil">
            {can(user.role, "intervenant", "brouillon") ? <IntervenantForm key={String(abandonne ?? "")} id={entry.id} values={entry.working} canPublish={canPublish} /> : <p className="text-sm text-slate-600">Lecture seule.</p>}
          </Card>
          {can(user.role, "emission", "brouillon") && (
            <Card
              title="Émissions et rôles"
              description="Le rôle est propre à chaque émission. Ces associations modifient les émissions concernées : en brouillon, elles ne sont visibles sur le site qu’après publication de l’émission."
            >
              <AppearancesForm
                participantId={entry.id}
                emissions={emissions.map((e) => ({ id: e.id, label: e.working.title }))}
                initialLinks={links}
                canPublish={can(user.role, "emission", "publier")}
              />
            </Card>
          )}
        </div>
        <div className="order-1 xl:order-2">
          <EntryStatus
            entry={entry}
            saved={typeof saved === "string" ? saved : undefined}
            publicPath={`/intervenants/${entry.slug}`}
            previewPath={`/admin/apercu/intervenants/${entry.slug}`}
            actions={<EntryActions key={entry.updatedAt + entry.state} type="intervenant" id={entry.id} state={entry.state} canPublish={canPublish} canDelete={can(user.role, "intervenant", "supprimer")} label={name} />}
          />
        </div>
      </div>
    </>
  );
}
