import type { EntryState } from "@/lib/admin/content";
import { STATE_LABELS } from "@/lib/admin/content";
import { DiscardSettingForm } from "./SettingsForms";
import { Card, LinkButton, StateBadge, formatDateTime } from "./ui";

/** Encadré d'état d'un contenu unique (textes, contact, soutien). */
export function SettingStatus({
  settingKey,
  state,
  updatedAt,
  publishedAt,
  previewPath,
  publicPath,
  canPublish,
}: {
  settingKey: "textes" | "contact" | "soutien";
  state: EntryState;
  updatedAt?: string;
  publishedAt?: string | null;
  previewPath: string;
  publicPath: string;
  canPublish: boolean;
}) {
  return (
    <Card title="Publication">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <StateBadge state={state} /> <span className="text-slate-600">{STATE_LABELS[state]}</span>
      </p>
      <p className="mt-2 text-sm text-slate-600">Dernière modification : {formatDateTime(updatedAt)}</p>
      {publishedAt && <p className="text-sm text-slate-600">Dernière publication : {formatDateTime(publishedAt)}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <LinkButton href={previewPath} variant="secondary" icon="eye">Prévisualiser</LinkButton>
        <a href={publicPath} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">Voir en ligne</a>
      </div>
      {canPublish && state === "modifie" && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <DiscardSettingForm settingKey={settingKey} />
        </div>
      )}
    </Card>
  );
}
