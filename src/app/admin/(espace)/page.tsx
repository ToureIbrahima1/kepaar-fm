import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/admin/auth";
import { recentContentChanges } from "@/lib/admin/audit";
import { listBackupStatus } from "@/lib/admin/backups";
import { adminList, entryTitle, type AdminEntry } from "@/lib/admin/content";
import { can } from "@/lib/admin/permissions";
import type { EntryType } from "@/lib/data/store";
import { Card, EmptyAdmin, LinkButton, PageTitle, StateBadge, formatDateTime } from "@/components/admin/ui";
import { Icon, type IconName } from "@/components/ui/Icon";

export const metadata: Metadata = { title: "Tableau de bord" };

const PATH: Record<EntryType, string> = { emission: "emissions", intervenant: "intervenants", enregistrement: "archives" };

export default async function DashboardPage() {
  const user = await requireUser();
  const show = (area: EntryType) => can(user.role, area, "lire");
  const [emissions, intervenants, recordings] = await Promise.all(
    (["emission", "intervenant", "enregistrement"] as const).map((t) => (show(t) ? adminList<unknown>(t) : Promise.resolve([] as AdminEntry<unknown>[]))),
  );
  const changes = can(user.role, "journal", "lire") ? await recentContentChanges(8) : null;
  const backups = can(user.role, "sauvegardes", "lire") ? await listBackupStatus() : null;
  const published = (list: AdminEntry<unknown>[]) => list.filter((e) => e.state !== "brouillon").length;
  const pending = ([["emission", emissions], ["intervenant", intervenants], ["enregistrement", recordings]] as const).flatMap(([type, list]) =>
    list.filter((e) => e.state !== "publie").map((e) => ({ type, entry: e })),
  );

  const stats: { type: EntryType; label: string; icon: IconName; list: AdminEntry<unknown>[] }[] = [
    { type: "emission", label: "Émissions publiées", icon: "mic", list: emissions },
    { type: "intervenant", label: "Intervenants publiés", icon: "users", list: intervenants },
    { type: "enregistrement", label: "Enregistrements publiés", icon: "archive", list: recordings },
  ];

  return (
    <>
      <PageTitle title={`Bonjour ${user.displayName}`} description="Vue d’ensemble des contenus du site. Les chiffres sont lus dans la base, au moment de l’affichage." />

      {stats.some((s) => show(s.type)) && (
        <ul className="grid gap-4 sm:grid-cols-3">
          {stats.filter((s) => show(s.type)).map((s) => (
            <li key={s.type}>
              <Link href={`/admin/${PATH[s.type]}`} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-brand-frame/40">
                <span className="flex size-11 items-center justify-center rounded-full bg-brand-blue/5 text-brand-blue">
                  <Icon name={s.icon} className="size-5" />
                </span>
                <span>
                  <span className="block text-3xl font-bold tabular-nums text-brand-blue">{published(s.list)}</span>
                  <span className="block text-sm text-slate-600">{s.label}</span>
                  {s.list.length > published(s.list) && <span className="block text-xs text-slate-500">+ {s.list.length - published(s.list)} en brouillon</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {stats.some((s) => show(s.type)) && (
          <Card title="Brouillons et modifications en attente">
            {pending.length === 0 ? (
              <EmptyAdmin>Rien en attente : tout est publié.</EmptyAdmin>
            ) : (
              <ul className="divide-y divide-slate-100">
                {pending.slice(0, 10).map(({ type, entry }) => (
                  <li key={`${type}-${entry.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <Link href={`/admin/${PATH[type]}/${entry.id}`} className="font-medium text-brand-blue hover:underline">{entryTitle(type, entry.working)}</Link>
                    <StateBadge state={entry.state} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {changes && (
          <Card title="Dernières modifications">
            {changes.length === 0 ? (
              <EmptyAdmin>Aucune modification enregistrée pour l’instant.</EmptyAdmin>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {changes.map((c) => (
                  <li key={c.id} className="py-2.5">
                    <p className="text-slate-800">{c.summary}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(c.at)} · {c.userLabel?.replace(/ <.*>$/, "") ?? "—"}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4"><LinkButton href="/admin/journal" variant="secondary">Voir tout le journal</LinkButton></div>
          </Card>
        )}

        {backups && (
          <Card title="Sauvegardes">
            {backups.length === 0 ? (
              <p className="text-sm text-amber-900">
                <strong>Non configurées.</strong> Aucune sauvegarde automatique n’est active pour l’instant. Voir la page Sauvegardes.
              </p>
            ) : (
              <ul className="space-y-1 text-sm">
                {backups.map((b) => (
                  <li key={b.target}>{b.target} : dernière réussite {formatDateTime(b.lastSuccessAt)}</li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {!stats.some((s) => show(s.type)) && (
          <Card title="Votre rubrique">
            <p className="text-sm text-slate-700">Utilisez le menu pour accéder aux contenus que votre rôle vous permet de gérer.</p>
          </Card>
        )}
      </div>
    </>
  );
}
