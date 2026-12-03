import Image from "next/image";
import type { ImageAsset } from "@/lib/domain/types";
import { Icon, type IconName } from "./Icon";

type MediaImageProps = {
  image?: ImageAsset;
  /** Icône affichée quand aucune image n'a encore été téléversée. */
  fallbackIcon: IconName;
  sizes: string;
  className?: string;
  imageClassName?: string;
};

/**
 * Image téléversée (couverture, photo) remplissant son conteneur,
 * ou visuel neutre aux couleurs de la radio si aucune image n'est fournie.
 * Le conteneur parent fixe les proportions (ex. `aspect-[16/10]`).
 */
export function MediaImage({ image, fallbackIcon, sizes, className = "", imageClassName = "" }: MediaImageProps) {
  return (
    <div className={`relative overflow-hidden bg-brand-blue/5 ${className}`}>
      {image ? (
        <Image src={image.src} alt={image.alt} fill sizes={sizes} className={`object-cover ${imageClassName}`} />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-brand-blue to-brand-frame text-white/70"
        >
          <Icon name={fallbackIcon} className="size-1/4 max-h-16 max-w-16" />
        </div>
      )}
    </div>
  );
}
