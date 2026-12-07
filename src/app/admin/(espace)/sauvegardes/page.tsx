import type { Metadata } from "next";
import { userWith } from "@/lib/admin/auth";
import { BACKUP_TARGET_LABELS, listBackupStatus } from "@/lib/admin/backups";
import { can } from "@/lib/admin/permissions";
import { formatBytes } from "@/lib/media/detect";
import { mediaUsage } from "@/lib/media/store";
import { CleanupForm } from "@/components/admin/AccountForms";
import { Card, Denied, Notice, PageTitle, formatDateTime } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Sauvegardes" };

export default async function BackupsPage() {
  const { user, allowed } = await userWith("sauvegardes", "lire");
  if (!allowed) return <Denied />;
  const [status, usage] = await Promise.all([listBackupStatus(), mediaUsage()]);
  return (
    <>
      <PageTitle title="Sauvegardes et fichiers" />
      <div className="space-y-6">
        <Card title="État des sauvegardes">
          {status.length === 0 ? (
            <Notice tone="warning">
              <strong>Sauvegardes non configurées.</strong> Aucune sauvegarde automatique n’est active pour l’instant. Elles seront mises en place lors de la mise en ligne
              (copie chiffrée de la base et des fichiers vers un stockage séparé), puis testées par une restauration d’essai avant d’être déclarées actives ici.
            </Notice>
          ) : (
            <ul className="space-y-3 text-sm">
              {status.map((b) => (
                <li key={b.target}>
                  <p className="font-semibold text-slate-800">{BACKUP_TARGET_LABELS[b.target] ?? b.target}</p>
                  <p className="text-slate-600">Dernière réussite : {formatDateTime(b.lastSuccessAt)} · dernière tentative : {formatDateTime(b.lastAttemptAt)}</p>
                  {b.stale && (
                    <p className="font-semibold text-red-700">En retard : aucune sauvegarde réussie depuis plus de 36 heures. Prévenez la personne responsable des sauvegardes.</p>
                  )}
                  {b.lastError && <p className="text-red-700">Dernière erreur : {b.lastError}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Fichiers téléversés" description="Affiches, photos et fichiers audio stockés pour le site.">
          <p className="text-sm text-slate-700">{usage.count} fichier{usage.count > 1 ? "s" : ""} · {formatBytes(usage.bytes)}</p>
          {can(user.role, "comptes", "supprimer") && (
            <div className="mt-4">
              <p className="mb-3 text-sm text-slate-600">Un fichier envoyé puis abandonné (formulaire non enregistré) reste stocké. Ce bouton supprime ceux qui ne sont utilisés par aucun contenu depuis plus de 24 heures.</p>
              <CleanupForm />
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
