"use client";

import { useId, useRef, useState } from "react";
import type { AudioAsset } from "@/lib/domain/types";
import { AUDIO_FORMATS_LABEL, AUDIO_MAX_BYTES, formatBytes } from "@/lib/media/detect";
import { toAdminMediaSrc } from "@/lib/media/paths";
import { toBase64Url } from "@/lib/admin/password";
import { formatDuration } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";

type Progress = { phase: "idle" } | { phase: "sending"; sent: number; total: number; retry?: number } | { phase: "error"; message: string };

const API = "/admin/api/televersement";
const MAX_RETRIES = 3;

async function post(url: string, body: BodyInit, json = false) {
  const response = await fetch(url, { method: "POST", body, headers: json ? { "Content-Type": "application/json" } : undefined });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown> & { error?: string };
  if (!response.ok) throw Object.assign(new Error(data.error ?? "L’envoi a échoué."), { status: response.status });
  return data;
}

/** Durée lue dans le vrai fichier par le navigateur (jamais estimée). */
function readDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const audio = document.createElement("audio");
    const url = URL.createObjectURL(file);
    const done = (value?: number) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    audio.preload = "metadata";
    audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : undefined);
    audio.onerror = () => done(undefined);
    setTimeout(() => done(undefined), 15000);
    audio.src = url;
  });
}

/**
 * Fichier audio d'un enregistrement : envoi en morceaux avec barre de progression,
 * reprise automatique d'un morceau en cas de coupure, annulation possible.
 */
export function AudioField({ initial, onUploading, error }: { initial?: AudioAsset; onUploading?: (busy: boolean) => void; error?: string }) {
  const id = useId();
  const [audio, setAudio] = useState<AudioAsset | undefined>(initial);
  const [progress, setProgress] = useState<Progress>({ phase: "idle" });
  const cancelled = useRef(false);

  async function upload(file: File) {
    if (file.size === 0) return setProgress({ phase: "error", message: "Le fichier est vide." });
    if (file.size > AUDIO_MAX_BYTES) return setProgress({ phase: "error", message: `Fichier trop lourd (${formatBytes(file.size)}) : 500 Mo au maximum.` });
    cancelled.current = false;
    onUploading?.(true);
    setProgress({ phase: "sending", sent: 0, total: file.size });
    type Session = { key: string; uploadId: string; partSize: number; mime: string };
    let session: Session | null = null;
    try {
      const head = toBase64Url(new Uint8Array(await file.slice(0, 64).arrayBuffer()));
      const [duration, started] = await Promise.all([
        readDuration(file),
        post(`${API}?op=start`, JSON.stringify({ filename: file.name, size: file.size, head }), true),
      ]);
      const current = started as unknown as Session;
      session = current;
      const { key, uploadId, partSize } = current;
      const parts: { partNumber: number; etag: string }[] = [];
      const count = Math.ceil(file.size / partSize);
      for (let n = 1; n <= count; n++) {
        if (cancelled.current) throw new Error("Envoi annulé.");
        const chunk = file.slice((n - 1) * partSize, Math.min(n * partSize, file.size));
        for (let attempt = 0; ; attempt++) {
          try {
            const part = await post(`${API}?op=part&key=${encodeURIComponent(key)}&uploadId=${encodeURIComponent(uploadId)}&n=${n}`, chunk);
            parts.push({ partNumber: Number(part.partNumber), etag: String(part.etag) });
            break;
          } catch (e) {
            const status = (e as { status?: number }).status;
            if ((status && status < 500) || attempt >= MAX_RETRIES || cancelled.current) throw e;
            setProgress({ phase: "sending", sent: (n - 1) * partSize, total: file.size, retry: attempt + 1 });
            await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
          }
        }
        setProgress({ phase: "sending", sent: Math.min(n * partSize, file.size), total: file.size });
      }
      const done = await post(`${API}?op=complete`, JSON.stringify({ key, uploadId, parts, filename: file.name }), true);
      setAudio({
        src: String(done.src),
        mimeType: String(done.mime),
        sizeBytes: Number(done.size),
        filename: file.name,
        ...(duration ? { durationSeconds: Math.round(duration) } : {}),
      });
      setProgress({ phase: "idle" });
    } catch (e) {
      const open = session as Session | null;
      if (open) void post(`${API}?op=abort`, JSON.stringify({ key: open.key, uploadId: open.uploadId }), true).catch(() => {});
      const message = e instanceof Error && e.message !== "Failed to fetch" ? e.message : "L’envoi a été interrompu : vérifiez la connexion et réessayez.";
      setProgress({ phase: "error", message });
    } finally {
      onUploading?.(false);
    }
  }

  const sending = progress.phase === "sending";
  const percent = sending ? Math.floor((progress.sent / progress.total) * 100) : 0;

  return (
    <fieldset className="rounded-xl border border-slate-200 p-4">
      <legend className="px-1 text-sm font-semibold text-slate-800">
        Fichier audio <span className="font-normal text-slate-500">(nécessaire pour l’écoute sur le site)</span>
      </legend>
      <input type="hidden" name="audioSrc" value={audio?.src ?? ""} />
      <input type="hidden" name="audioMime" value={audio?.mimeType ?? ""} />
      <input type="hidden" name="audioSize" value={audio?.sizeBytes ?? ""} />
      <input type="hidden" name="audioFilename" value={audio?.filename ?? ""} />
      <input type="hidden" name="audioDuration" value={audio?.durationSeconds ?? ""} />

      {audio && !sending && (
        <div className="mb-4 space-y-2">
          <p className="text-sm text-slate-800">
            <span className="font-semibold">{audio.filename ?? "Fichier importé"}</span>
            {audio.sizeBytes ? ` · ${formatBytes(audio.sizeBytes)}` : ""}
            {audio.durationSeconds ? ` · durée ${formatDuration(audio.durationSeconds)}` : " · durée non lue"}
          </p>
          <audio controls preload="none" src={toAdminMediaSrc(audio.src)} className="w-full" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`${id}-fichier`} className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 ${sending ? "opacity-60" : "cursor-pointer hover:bg-slate-50"}`}>
          <Icon name="upload" className="size-4" />
          {audio ? "Remplacer le fichier" : "Choisir un fichier audio"}
        </label>
        <input
          id={`${id}-fichier`}
          type="file"
          accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav,.flac"
          className="sr-only"
          disabled={sending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
            e.target.value = "";
          }}
        />
        {sending && (
          <button type="button" onClick={() => (cancelled.current = true)} className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-red-700 hover:bg-red-50">
            Annuler l’envoi
          </button>
        )}
        {audio && !sending && (
          <button type="button" onClick={() => setAudio(undefined)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-red-700 hover:bg-red-50">
            <Icon name="trash" className="size-4" />
            Retirer le fichier
          </button>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500">{AUDIO_FORMATS_LABEL}, 500 Mo au maximum. L’envoi se fait par morceaux ; gardez cette page ouverte jusqu’à la fin.</p>

      {sending && (
        <div className="mt-4" role="status" aria-live="polite">
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full rounded-full bg-brand-green transition-[width]" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-1.5 text-sm text-slate-700">
            Envoi : {percent} % ({formatBytes(progress.sent)} sur {formatBytes(progress.total)})
            {progress.retry ? ` — nouvelle tentative ${progress.retry}/${MAX_RETRIES}…` : ""}
          </p>
        </div>
      )}
      {(progress.phase === "error" || error) && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          {progress.phase === "error" ? progress.message : error}
        </p>
      )}
    </fieldset>
  );
}
