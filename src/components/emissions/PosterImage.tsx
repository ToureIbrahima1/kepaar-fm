import Image from "next/image";
import type { ImageAsset } from "@/lib/domain/types";
import { MediaImage } from "@/components/ui/MediaImage";

type PosterImageProps = {
  image?: ImageAsset;
  /**
   * `frame` : cadre de hauteur fixe (cartes alignées), affiche entière au centre.
   * `natural` : affiche aussi large que possible, dans la limite de sa taille réelle.
   * Dans les deux cas l'affiche n'est JAMAIS agrandie au-delà de ses dimensions natives.
   */
  variant?: "frame" | "natural";
  sizes?: string;
  className?: string;
  preload?: boolean;
};

const backdrop = "bg-linear-to-br from-brand-blue/[0.07] via-white to-brand-green/[0.07]";

/**
 * Affiche d'émission. Les affiches contiennent du texte : elles sont toujours
 * montrées ENTIÈRES (jamais recadrées), jamais agrandies (seulement réduites si
 * la place manque) et servies telles quelles (`unoptimized`), pour que le
 * fichier reçu soit strictement l'original fourni par la radio.
 */
export function PosterImage({
  image,
  variant = "frame",
  sizes = "100vw",
  className = "",
  preload = false,
}: PosterImageProps) {
  if (!image) {
    return (
      <MediaImage fallbackIcon="mic" sizes={sizes} className={`h-64 ${className}`} />
    );
  }

  if (!image.width || !image.height) {
    // Dimensions inconnues : affichage entier dans le cadre (à éviter : renseigner width/height).
    return (
      <div className={`relative h-64 p-6 ${backdrop} ${className}`}>
        <div className="relative size-full">
          <Image src={image.src} alt={image.alt} fill unoptimized preload={preload} sizes={sizes} className="object-contain" />
        </div>
      </div>
    );
  }

  if (variant === "natural") {
    return (
      <div className={`flex items-center justify-center p-6 sm:p-8 ${backdrop} ${className}`}>
        <Image
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          unoptimized
          preload={preload}
          className="h-auto w-full rounded-md shadow-lg shadow-brand-blue/15"
          style={{ maxWidth: image.width }}
        />
      </div>
    );
  }

  return (
    // Hauteur fixe : la zone intérieure (256 px − 2 × 24 px = 208 px) accueille les
    // affiches de 206 px à leur taille réelle ; les plus grandes sont réduites, jamais l'inverse.
    <div className={`flex h-64 items-center justify-center p-6 ${backdrop} ${className}`}>
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        unoptimized
        preload={preload}
        className="h-auto max-h-full w-auto max-w-full rounded-md shadow-lg shadow-brand-blue/15"
      />
    </div>
  );
}
