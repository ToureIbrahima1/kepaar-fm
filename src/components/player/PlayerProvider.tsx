"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PLAYER_HEIGHT_CLASS, PlayerBar } from "./PlayerBar";

/** Ce que le lecteur doit lire : uniquement un enregistrement publié avec un vrai fichier. */
export type PlayerTrack = {
  id: string;
  title: string;
  emissionTitle: string;
  src: string;
};

export type PlayerState = {
  track: PlayerTrack | null;
  playing: boolean;
  /** Secondes écoulées. */
  currentTime: number;
  /** Durée réelle lue dans le fichier ; `undefined` tant qu'elle n'est pas connue. */
  duration: number | undefined;
  volume: number;
  muted: boolean;
  /** Message d'erreur en français si le fichier ne peut pas être lu. */
  error: string | null;
};

type PlayerActions = {
  /** Charge et lance un enregistrement ; s'il est déjà chargé, bascule lecture/pause. */
  play: (track: PlayerTrack) => void;
  toggle: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  close: () => void;
};

const PlayerContext = createContext<(PlayerState & PlayerActions) | null>(null);

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error("usePlayer doit être utilisé dans <PlayerProvider>.");
  return context;
}

/**
 * Lecteur audio PERSISTANT du site public.
 *
 * Monté une seule fois dans app/(site)/layout.tsx : la mise en page est conservée
 * d'une page à l'autre, donc l'élément <audio> n'est ni détruit ni réinitialisé
 * pendant la navigation, et la lecture continue.
 * Il n'apparaît que lorsqu'un vrai fichier est en cours de lecture.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<PlayerState>({
    track: null,
    playing: false,
    currentTime: 0,
    duration: undefined,
    volume: 1,
    muted: false,
    error: null,
  });

  const update = (patch: Partial<PlayerState>) => setState((s) => ({ ...s, ...patch }));

  const play = useCallback((track: PlayerTrack) => {
    const audio = audioRef.current;
    if (!audio) return;
    setState((s) => {
      if (s.track?.id === track.id) {
        if (audio.paused) void audio.play().catch(() => {});
        else audio.pause();
        return s;
      }
      audio.src = track.src;
      audio.load();
      void audio.play().catch(() => {});
      return { ...s, track, currentTime: 0, duration: undefined, error: null };
    });
  }, []);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    if (audio.paused) void audio.play().catch(() => {});
    else audio.pause();
  }, []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.min(Math.max(seconds, 0), audio.duration);
  }, []);

  const setVolume = useCallback((volume: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.min(Math.max(volume, 0), 1);
    audio.muted = audio.volume === 0;
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    if (!audio.muted && audio.volume === 0) audio.volume = 0.5;
  }, []);

  const close = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setState((s) => ({ ...s, track: null, playing: false, currentTime: 0, duration: undefined, error: null }));
  }, []);

  // Synchronisation avec les événements réels de l'élément audio.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => update({ currentTime: audio.currentTime });
    const onDuration = () => update({ duration: Number.isFinite(audio.duration) ? audio.duration : undefined });
    const onPlay = () => update({ playing: true, error: null });
    const onPause = () => update({ playing: false });
    const onVolume = () => update({ volume: audio.volume, muted: audio.muted });
    const onError = () =>
      audio.getAttribute("src") &&
      update({ playing: false, error: "Ce fichier audio ne peut pas être lu pour le moment." });
    const events: [string, () => void][] = [
      ["timeupdate", onTime],
      ["seeked", onTime],
      ["durationchange", onDuration],
      ["loadedmetadata", onDuration],
      ["play", onPlay],
      ["pause", onPause],
      ["ended", onPause],
      ["volumechange", onVolume],
      ["error", onError],
    ];
    events.forEach(([name, handler]) => audio.addEventListener(name, handler));
    return () => events.forEach(([name, handler]) => audio.removeEventListener(name, handler));
  }, []);

  const value = useMemo(
    () => ({ ...state, play, toggle, seek, setVolume, toggleMute, close }),
    [state, play, toggle, seek, setVolume, toggleMute, close],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      {/* Élément audio unique, jamais démonté pendant la navigation. */}
      <audio ref={audioRef} preload="metadata" className="hidden" />
      {state.track && (
        <>
          {/* Réserve la hauteur du lecteur en bas de page : il ne masque jamais le contenu. */}
          <div aria-hidden="true" className={`shrink-0 ${PLAYER_HEIGHT_CLASS}`} />
          <PlayerBar />
        </>
      )}
    </PlayerContext.Provider>
  );
}
