/**
 * Identité officielle de la radio — source unique dans le code.
 * Toute valeur ici doit rester conforme à CLAUDE.md (relevée sur le logo officiel).
 * Ces éléments d'identité ne changent pas : ils ne sont donc pas modifiables depuis
 * l'administration. Les textes, coordonnées et numéros de dons, eux, le sont
 * (base de données, voir src/lib/data/).
 */
const name = "Kepaar FM";
const frequency = "99.7 FM";
const tagline = "Informer et Eduquer";

export const site = {
  name,
  frequency,
  tagline,
  /** Adresse prévue du site (domaine pas encore acheté) : sert aux liens de partage et au plan du site. */
  url: "https://www.kepaarfm.sn",
  /** Ville et pays, tels qu'ils figurent dans le texte de présentation officiel. */
  location: { city: "Kaolack", country: "Sénégal" },
  logo: {
    src: "/images/logo-kepaar-fm.jpg",
    width: 782,
    height: 452,
    alt: `Logo de ${name}, ${frequency}, ${tagline}`,
  },
} as const;
