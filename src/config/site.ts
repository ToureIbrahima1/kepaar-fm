/**
 * Identité officielle de la radio — source unique dans le code.
 * Toute valeur ici doit rester conforme à CLAUDE.md (relevée sur le logo officiel).
 */
const name = "Kepaar FM";
const frequency = "99.7 FM";
const tagline = "Informer et Eduquer";

export const site = {
  name,
  frequency,
  tagline,
  /** Ville et pays, communiqués par la radio (texte de présentation officiel). */
  location: { city: "Kaolack", country: "Sénégal" },
  logo: {
    src: "/images/logo-kepaar-fm.jpg",
    width: 782,
    height: 452,
    alt: `Logo de ${name}, ${frequency}, ${tagline}`,
  },
  /**
   * Coordonnées officielles : `null` tant qu'elles n'ont pas été communiquées.
   * Ne jamais y mettre de valeur inventée.
   */
  contact: {
    address: null as string | null,
    phone: null as string | null,
    email: null as string | null,
    socials: [] as { label: string; href: string }[],
  },
} as const;
