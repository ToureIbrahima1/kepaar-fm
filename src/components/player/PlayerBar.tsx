"use client";

import { Icon } from "@/components/ui/Icon";
import { formatClock } from "@/lib/archives/filter";
import { usePlayer } from "./PlayerProvider";

/**
 * Hauteur fixe de la barre, réservée en bas de page par un espace équivalent
 * (voir PlayerProvider) : le lecteur ne recouvre jamais le contenu ni le pied de page.
 * Deux lignes sur téléphone, une seule à partir de 640 px.
 */
export const PLAYER_HEIGHT_CLASS = "h-28 sm:h-20";

/**
 * Barre de lecture fixée en bas de l'écran.
 * Sous le menu mobile (z-40/z-50) : elle ne masque jamais la navigation.
 */
export function PlayerBar() {
  const { track, playing, currentTime, duration, volume, muted, error, toggle, seek, setVolume, toggleMute, close } =
    usePlayer();
  if (!track) return null;

  const known = duration !== undefined;
  const progress = known && duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  return (
    <section
      aria-label="Lecteur audio"
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-brand-blue/15 bg-white/95 shadow-[0_-6px_24px_rgba(9,34,104,0.08)] backdrop-blur ${PLAYER_HEIGHT_CLASS}`}
    >
      <div className="mx-auto grid h-full max-w-6xl grid-cols-[auto_1fr_auto] grid-rows-2 items-center gap-x-3 px-4 sm:grid-cols-[auto_minmax(0,16rem)_1fr_auto_auto] sm:grid-rows-1 sm:gap-x-5 sm:px-6">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Mettre en pause" : "Lire"}
          className="flex size-11 items-center justify-center rounded-full bg-brand-blue text-white transition hover:bg-brand-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-frame"
        >
          <Icon name={playing ? "pause" : "play"} className="size-5" />
        </button>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-brand-ink" title={track.title}>
            {track.title}
          </p>
          <p className="truncate text-xs text-brand-ink/65">{error ?? track.emissionTitle}</p>
        </div>

        {/* Progression : sur téléphone, toute la deuxième ligne. */}
        <div className="col-span-3 row-start-2 flex items-center gap-3 sm:col-span-1 sm:col-start-3 sm:row-start-1">
          <span className="w-12 text-right text-xs tabular-nums text-brand-ink/70">{formatClock(known ? currentTime : undefined)}</span>
          <input
            type="range"
            min={0}
            max={known ? duration : 0}
            step={1}
            value={known ? currentTime : 0}
            disabled={!known}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Position de lecture"
            aria-valuetext={`${formatClock(currentTime)} sur ${formatClock(duration)}`}
            className="player-range h-1.5 min-w-0 flex-1 cursor-pointer disabled:cursor-default"
            style={{ ["--progress" as string]: `${progress * 100}%` }}
          />
          <span className="w-12 text-xs tabular-nums text-brand-ink/70">{formatClock(duration)}</span>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Rétablir le son" : "Couper le son"}
            aria-pressed={muted}
            className="flex size-9 items-center justify-center rounded-full text-brand-blue hover:bg-brand-blue/5 focus-visible:outline-2 focus-visible:outline-brand-frame sm:hidden"
          >
            <Icon name={muted ? "volumeOff" : "volume"} className="size-5" />
          </button>
        </div>

        {/* Volume : bureau uniquement (sur téléphone, les touches de l'appareil s'en chargent). */}
        <div className="hidden items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Rétablir le son" : "Couper le son"}
            aria-pressed={muted}
            className="flex size-9 items-center justify-center rounded-full text-brand-blue hover:bg-brand-blue/5 focus-visible:outline-2 focus-visible:outline-brand-frame"
          >
            <Icon name={muted ? "volumeOff" : "volume"} className="size-5" />
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            aria-valuetext={`${Math.round((muted ? 0 : volume) * 100)} %`}
            className="player-range h-1.5 w-24 cursor-pointer"
            style={{ ["--progress" as string]: `${(muted ? 0 : volume) * 100}%` }}
          />
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="Fermer le lecteur"
          className="col-start-3 row-start-1 flex size-9 items-center justify-center rounded-full text-brand-ink/60 hover:bg-brand-blue/5 hover:text-brand-ink focus-visible:outline-2 focus-visible:outline-brand-frame sm:col-start-5"
        >
          <Icon name="close" className="size-5" />
        </button>
      </div>
    </section>
  );
}
