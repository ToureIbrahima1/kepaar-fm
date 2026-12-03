import Link from "next/link";
import type { ReactNode } from "react";
import { participantDisplayName, type Participant } from "@/lib/domain/types";
import type { RecordingWithEmission } from "@/lib/data/queries";
import { formatBroadcastDate, formatDuration } from "@/lib/format";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";

type RecordingListProps = {
  recordings: RecordingWithEmission[];
  /** Participants publiés, pour afficher les noms liés à chaque enregistrement. */
  participantsById: Map<string, Participant>;
  /** Masquer le nom de l'émission (inutile sur la page de l'émission elle-même). */
  hideEmission?: boolean;
  emptyTitle?: string;
  emptyAction?: ReactNode;
};

/**
 * Liste d'enregistrements : titre, date, émission, participants.
 * Le lecteur audio sera ajouté à l'étape dédiée.
 */
export function RecordingList({
  recordings,
  participantsById,
  hideEmission = false,
  emptyTitle = "Aucun enregistrement disponible pour le moment",
  emptyAction,
}: RecordingListProps) {
  if (recordings.length === 0) {
    return <EmptyState icon="archive" title={emptyTitle} action={emptyAction} />;
  }

  return (
    <ul className="divide-y divide-brand-blue/10 rounded-2xl border border-brand-blue/10 bg-white">
      {recordings.map((recording) => {
        const participants = recording.participantIds.flatMap((id) => {
          const p = participantsById.get(id);
          return p ? [p] : [];
        });
        return (
          <li key={recording.id} className="flex gap-4 p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-blue/5 text-brand-blue">
              <Icon name="mic" className="size-5" />
            </span>
            <div className="min-w-0">
              <h3 className="font-semibold text-brand-blue">{recording.title}</h3>
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-brand-ink/70">
                <time dateTime={recording.broadcastDate}>{formatBroadcastDate(recording.broadcastDate)}</time>
                {recording.audio.durationSeconds ? (
                  <span>{formatDuration(recording.audio.durationSeconds)}</span>
                ) : null}
                {!hideEmission && (
                  <Link href={`/emissions/${recording.emission.slug}`} className="font-medium text-brand-green hover:underline">
                    {recording.emission.title}
                  </Link>
                )}
              </p>
              {participants.length > 0 && (
                <p className="mt-1 text-sm text-brand-ink/70">
                  Avec{" "}
                  {participants.map((p, i) => (
                    <span key={p.id}>
                      {i > 0 && ", "}
                      <Link href={`/participants/${p.slug}`} className="underline-offset-4 hover:underline">
                        {participantDisplayName(p)}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
