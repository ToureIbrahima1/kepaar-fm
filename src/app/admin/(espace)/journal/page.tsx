import type { Metadata } from "next";
import Link from "next/link";
import { userWith } from "@/lib/admin/auth";
import { listAudit } from "@/lib/admin/audit";
import { Card, Denied, EmptyAdmin, PageTitle, formatDateTime } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Journal" };

const OUTCOME = { ok: "", refuse: "Refusé", echec: "Échec" } as const;
const PAGE = 50;

export default async function JournalPage({ searchParams }: PageProps<"/admin/journal">) {
  const { allowed } = await userWith("journal", "lire");
  if (!allowed) return <Denied />;
  const before = Number((await searchParams).avant) || undefined;
  const entries = await listAudit({ limit: PAGE, before });
  return (
    <>
      <PageTitle title="Journal des opérations" description="Qui a fait quoi, et quand : modifications, publications, connexions, refus d’accès. Ce journal ne peut pas être modifié." />
      <Card>
        {entries.length === 0 ? (
          <EmptyAdmin>Aucune opération enregistrée.</EmptyAdmin>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {entries.map((e) => (
              <li key={e.id} className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr]">
                <span className="text-xs text-slate-500">{formatDateTime(e.at)}</span>
                <span>
                  <span className="text-slate-800">{e.summary ?? e.action}</span>
                  {e.outcome !== "ok" && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800">{OUTCOME[e.outcome]}</span>}
                  <span className="block text-xs text-slate-500">{e.userLabel ?? "Visiteur non connecté"} · {e.action}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {entries.length === PAGE && (
          <Link href={`/admin/journal?avant=${entries[entries.length - 1].id}`} className="mt-4 inline-block text-sm font-semibold text-brand-blue hover:underline">Opérations plus anciennes</Link>
        )}
      </Card>
    </>
  );
}
