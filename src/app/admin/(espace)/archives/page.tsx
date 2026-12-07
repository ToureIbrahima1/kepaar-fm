import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { adminList } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import type { EmissionData, RecordingData } from "@/lib/data/entities";
import { formatBroadcastDate } from "@/lib/format";
import { EntryList } from "@/components/admin/EntryPage";
import { Denied } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Archives audio" };

export default async function AdminArchivesPage({ searchParams }: PageProps<"/admin/archives">) {
  const { user, allowed } = await userWith("enregistrement", "lire");
  if (!allowed) return <Denied />;
  const [entries, emissions] = await Promise.all([adminList<RecordingData>("enregistrement"), adminList<EmissionData>("emission")]);
  const emissionTitle = new Map(emissions.map((e) => [e.id, e.working.title]));
  entries.sort((a, b) => b.working.broadcastDate.localeCompare(a.working.broadcastDate));
  return (
    <EntryList
      title="Archives audio"
      description="Les enregistrements des émissions. Un enregistrement publié n’est visible que si son émission l’est aussi ; sans fichier audio, la lecture est indisponible."
      basePath="/admin/archives"
      entries={entries}
      label={(r) => r.title}
      detail={(r) => `${emissionTitle.get(r.emissionId) ?? "Émission supprimée"} · ${formatBroadcastDate(r.broadcastDate)}${r.audio ? "" : " · sans fichier audio"}`}
      canCreate={can(user.role, "enregistrement", "brouillon")}
      createLabel="Nouvel enregistrement"
      deleted={(await searchParams).supprime === "1"}
    />
  );
}
