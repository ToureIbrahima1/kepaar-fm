import Image from "next/image";
import { site } from "@/config/site";

type BrandLogoProps = {
  className?: string;
  preload?: boolean;
};

/** Logo officiel, affiché tel quel (fichier jamais modifié). */
export function BrandLogo({ className, preload = false }: BrandLogoProps) {
  return (
    <Image
      src={site.logo.src}
      width={site.logo.width}
      height={site.logo.height}
      alt={site.logo.alt}
      preload={preload}
      sizes="(min-width: 640px) 480px, 90vw"
      className={className}
    />
  );
}
