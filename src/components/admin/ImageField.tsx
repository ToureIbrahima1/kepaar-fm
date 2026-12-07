"use client";

import { useId, useState } from "react";
import type { ImageAsset } from "@/lib/domain/types";
import { IMAGE_MAX_BYTES, formatBytes } from "@/lib/media/detect";
import { toAdminMediaSrc } from "@/lib/media/paths";
import { Icon } from "@/components/ui/Icon";
import { inputClass } from "./ui";

/**
 * Affiche ou photo : téléversement immédiat (fichier conservé tel quel, sans
 * recompression), aperçu en taille réelle limitée, description pour l'accessibilité.
 * Les valeurs sont transmises au formulaire par des champs cachés `<prefix>Src`, etc.
 */
export function ImageField({
  prefix,
  label,
  initial,
  onUploading,
  error,
}: {
  prefix: string;
  label: string;
  initial?: ImageAsset;
  onUploading?: (busy: boolean) => void;
  error?: string;
}) {
  const id = useId();
  const [image, setImage] = useState<ImageAsset | undefined>(initial);
  const [status, setStatus] = useState<{ busy: boolean; error?: string }>({ busy: false });

  async function upload(file: File) {
    if (file.size > IMAGE_MAX_BYTES) {
      setStatus({ busy: false, error: `Image trop lourde (${formatBytes(file.size)}) : 10 Mo au maximum.` });
      return;
    }
    setStatus({ busy: true });
    onUploading?.(true);
    try {
      const response = await fetch("/admin/api/televersement?op=image", {
        method: "POST",
        headers: { "X-Filename": encodeURIComponent(file.name) },
        body: file,
      });
      const data = (await response.json().catch(() => ({}))) as { src?: string; width?: number | null; height?: number | null; error?: string };
      if (!response.ok || !data.src) throw new Error(data.error ?? "L’envoi a échoué.");
      setImage({ src: data.src, alt: image?.alt ?? "", ...(data.width && data.height ? { width: data.width, height: data.height } : {}) });
      setStatus({ busy: false });
    } catch (e) {
      setStatus({ busy: false, error: e instanceof Error && e.message !== "Failed to fetch" ? e.message : "L’envoi a échoué : vérifiez la connexion et réessayez." });
    } finally {
      onUploading?.(false);
    }
  }

  return (
    <fieldset className="rounded-xl border border-slate-200 p-4">
      <legend className="px-1 text-sm font-semibold text-slate-800">
        {label} <span className="font-normal text-slate-500">(facultatif)</span>
      </legend>
      <input type="hidden" name={`${prefix}Src`} value={image?.src ?? ""} />
      <input type="hidden" name={`${prefix}Width`} value={image?.width ?? ""} />
      <input type="hidden" name={`${prefix}Height`} value={image?.height ?? ""} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex size-40 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
          {image ? (
            // Aperçu affiché entier, jamais agrandi au-delà de sa taille réelle.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={toAdminMediaSrc(image.src)} alt="" className="h-auto max-h-full w-auto max-w-full object-contain" />
          ) : (
            <Icon name="file" className="size-8 text-slate-400" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <label htmlFor={`${id}-fichier`} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            <Icon name="upload" className="size-4" />
            {image ? "Remplacer l’image" : "Choisir une image"}
          </label>
          <input
            id={`${id}-fichier`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={status.busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
          {image && (
            <button type="button" onClick={() => setImage(undefined)} className="ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-red-700 hover:bg-red-50">
              <Icon name="trash" className="size-4" />
              Retirer
            </button>
          )}
          <p className="text-xs text-slate-500">JPEG, PNG ou WebP, 10 Mo au maximum. Le fichier est conservé tel quel, sans recadrage ni compression.</p>
          {image?.width && <p className="text-xs text-slate-500">Taille réelle : {image.width} × {image.height} pixels.</p>}
          {status.busy && <p role="status" className="text-sm text-slate-700">Envoi de l’image…</p>}
          {(status.error || error) && <p role="alert" className="text-sm font-medium text-red-700">{status.error ?? error}</p>}
          {image && (
            <div>
              <label htmlFor={`${id}-alt`} className="block text-sm font-semibold text-slate-800">
                Description de l’image <span className="font-normal text-slate-500">(pour les personnes malvoyantes)</span>
              </label>
              <input id={`${id}-alt`} name={`${prefix}Alt`} defaultValue={image.alt} maxLength={300} className={`mt-1.5 ${inputClass}`} />
            </div>
          )}
        </div>
      </div>
    </fieldset>
  );
}
