"use client";

import { Icon } from "@/components/ui/Icon";
import { usePlayer, type PlayerTrack } from "./PlayerProvider";

type PlayButtonProps = {
  /** Absent tant que le fichier audio n'a pas été importé : bouton désactivé, sans fausse lecture. */
  track?: PlayerTrack;
  className?: string;
};

/** Lance l'enregistrement dans le lecteur persistant (ou le met en pause). */
export function PlayButton({ track, className = "" }: PlayButtonProps) {
  const player = usePlayer();
  const base =
    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-frame";

  if (!track) {
    return (
      <button type="button" disabled className={`${base} cursor-not-allowed bg-brand-blue/5 text-brand-ink/55 ${className}`}>
        <Icon name="play" className="size-4" />
        Audio bientôt disponible
      </button>
    );
  }

  const isCurrent = player.track?.id === track.id;
  const isPlaying = isCurrent && player.playing;
  return (
    <button
      type="button"
      onClick={() => player.play(track)}
      aria-label={`${isPlaying ? "Mettre en pause" : "Écouter"} : ${track.title}`}
      className={`${base} ${isCurrent ? "bg-brand-green text-white hover:bg-brand-green/90" : "bg-brand-blue text-white hover:bg-brand-blue/90"} ${className}`}
    >
      <Icon name={isPlaying ? "pause" : "play"} className="size-4" />
      {isPlaying ? "Pause" : isCurrent ? "Reprendre" : "Écouter"}
    </button>
  );
}
