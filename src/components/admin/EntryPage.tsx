import Link from "next/link";
import type { ReactNode } from "react";
import type { AdminEntry } from "@/lib/admin/content";
import { STATE_LABELS } from "@/lib/admin/content";
import { Icon } from "@/components/ui/Icon";
import { Card, EmptyAdmin, LinkButton, Notice, PageTitle, StateBadge, formatDateTime } from "./ui";

/** Liste d'un type de contenu (émissions, intervenants, enregistrements). */
export function EntryList<T>({
  title,
  description,
  basePath,
  entries,
  label,
  detail,
  canCreate,
  createLabel,
  deleted,
}: {
  title: string;
  description: ReactNode;
  basePath: string;
  entries: AdminEntry<T>[];
  label: (data: T) => string;
  detail?: (data: T) => ReactNode;
  canCreate: boolean;
  createLabel: string;
  deleted?: boolean;
}) {
  return (
    <>
      <PageTitle title={title} description={description} actions={canCreate ? <LinkButton href={`${basePath}/nouveau`} icon="plus">{createLabel}</LinkButton> : undefined} />
      {deleted && <div className="mb-4"><Notice tone="success">Supprimé.</Notice></div>}
      {entries.length === 0 ? (
        <EmptyAdmin>Aucun élément pour l’instant.</EmptyAdmin>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link href={`${basePath}/${entry.id}`} className="flex flex-col gap-1 px-4 py-3.5 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
                <span className="min-w-0">
                  <span className="block font-semibold text-brand-blue">{label(entry.working)}</span>
                  {detail && <span className="block text-sm text-slate-600">{detail(entry.working)}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <StateBadge state={entry.state} />
                  <span className="text-xs text-slate-500">modifié le {formatDateTime(entry.updatedAt)}</span>
                  <Icon name="arrowRight" className="hidden size-4 text-slate-400 sm:block" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Encadré « État » d'une fiche : état de publication, adresses, aperçu, actions. */
export function EntryStatus<T>({
  entry,
  publicPath,
  previewPath,
  saved,
  actions,
}: {
  entry: AdminEntry<T>;
  publicPath?: string;
  previewPath: string;
  saved?: string;
  actions: ReactNode;
}) {
  return (
    <Card title="Publication">
      {((saved === "publie" && entry.state === "publie") || (saved === "brouillon" && entry.state === "brouillon")) && (
        <div className="mb-4">
          <Notice tone="success">{saved === "publie" ? "Créé et publié : le site public est à jour." : "Créé en brouillon. Il n’est pas visible sur le site tant qu’il n’est pas publié."}</Notice>
        </div>
      )}
      <dl className="space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <dt className="font-semibold text-slate-700">État :</dt>
          <dd className="flex items-center gap-2"><StateBadge state={entry.state} /> <span className="text-slate-600">{STATE_LABELS[entry.state]}</span></dd>
        </div>
        <div>
          <dt className="inline font-semibold text-slate-700">Dernière modification : </dt>
          <dd className="inline text-slate-600">{formatDateTime(entry.updatedAt)}</dd>
        </div>
        {entry.publishedAt && (
          <div>
            <dt className="inline font-semibold text-slate-700">Dernière publication : </dt>
            <dd className="inline text-slate-600">{formatDateTime(entry.publishedAt)}</dd>
          </div>
        )}
      </dl>
      {entry.state === "modifie" && (
        <p className="mt-3 text-sm text-amber-900">Le site public affiche encore la version publiée précédente, jusqu’à la publication des modifications.</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <LinkButton href={previewPath} variant="secondary" icon="eye">Prévisualiser</LinkButton>
        {publicPath && entry.state !== "brouillon" && (
          <a href={publicPath} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            Voir en ligne
          </a>
        )}
      </div>
      <div className="mt-4 border-t border-slate-100 pt-4">{actions}</div>
    </Card>
  );
}
