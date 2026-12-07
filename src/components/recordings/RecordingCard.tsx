import Image from "next/image";
import Link from "next/link";
import type { ArchiveItem } from "@/lib/archives/filter";
import { formatBroadcastDate, formatDuration } from "@/lib/format";
import { PlayButton } from "@/components/player/PlayButton";
import { Icon } from "@/components/ui/Icon";

type RecordingCardProps = {
  item: ArchiveItem;
  /** Masquer l'émission (inutile sur la page de l'émission elle-même). */
  hideEmission?: boolean;
};

/**
 * Carte d'enregistrement : affiche de l'émission (réduite, jamais agrandie),
 * titre, date, durée réelle si connue, émission, intervenants et rôles, thèmes.
 */
export function RecordingCard({ item, hideEmission = false }: RecordingCardProps) {
  const cover = item.emission.cover;
  return (
    <article className="flex gap-4 rounded-2xl border border-brand-blue/10 bg-white p-4 shadow-sm sm:gap-5 sm:p-5">
      <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-brand-blue/[0.07] via-white to-brand-green/[0.07] p-1.5 sm:size-20">
        {cover?.width && cover.height ? (
          <Image
            src={cover.src}
            alt=""
            width={cover.width}
            height={cover.height}
            unoptimized
            className="h-auto max-h-full w-auto max-w-full rounded"
          />
        ) : (
          <Icon name="mic" className="size-6 text-brand-blue" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="font-semibold leading-snug text-brand-blue">{item.title}</h3>
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-brand-ink/70">
          <time dateTime={item.broadcastDate}>{formatBroadcastDate(item.broadcastDate)}</time>
          {item.durationSeconds !== undefined && <span>{formatDuration(item.durationSeconds)}</span>}
          {!hideEmission && (
            <Link href={`/emissions/${item.emission.slug}`} className="font-medium text-brand-green hover:underline">
              {item.emission.title}
            </Link>
          )}
        </p>
        {item.participants.length > 0 && (
          <p className="mt-1 text-sm text-brand-ink/70">
            Avec{" "}
            {item.participants.map((p, i) => (
              <span key={p.slug}>
                {i > 0 && ", "}
                <Link href={`/intervenants/${p.slug}`} className="underline-offset-4 hover:underline">
                  {p.name}
                </Link>
                {p.role && <span className="text-brand-ink/55"> ({p.role})</span>}
              </span>
            ))}
          </p>
        )}
        {item.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-brand-ink/75">{item.description}</p>
        )}
        {item.topics.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Thèmes">
            {item.topics.map((topic) => (
              <li key={topic} className="rounded-full bg-brand-blue/5 px-2.5 py-0.5 text-xs text-brand-blue">
                {topic}
              </li>
            ))}
          </ul>
        )}
        <PlayButton
          className="mt-3"
          track={
            item.audioSrc
              ? { id: item.id, title: item.title, emissionTitle: item.emission.title, src: item.audioSrc }
              : undefined
          }
        />
      </div>
    </article>
  );
}

/** Liste simple d'enregistrements (pages émission et participant, accueil). */
export function RecordingCards({ items, hideEmission = false }: { items: ArchiveItem[]; hideEmission?: boolean }) {
  return (
    <ul className="grid gap-4">
      {items.map((item) => (
        <li key={item.id}>
          <RecordingCard item={item} hideEmission={hideEmission} />
        </li>
      ))}
    </ul>
  );
}
