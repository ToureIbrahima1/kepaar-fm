import type { Emission, Participant } from "@/lib/domain/types";

/**
 * CONTENUS RÉELS fournis par la radio (émissions et intervenants).
 *
 * Règles :
 * - les graphies des noms sont celles communiquées par la radio : elles font foi,
 *   même si une affiche présente une variante ;
 * - le rôle de chaque personne est propre à chaque émission ;
 * - aucune biographie, description, fréquence ou horaire de diffusion n'est
 *   ajouté tant que la radio ne l'a pas fourni ;
 * - les affiches sont des copies strictement identiques des originaux
 *   (racine du projet) : ne jamais les modifier, compresser ni recadrer.
 *
 * CONTENU INITIAL : ces données ne servent qu'à remplir la base au premier démarrage
 * (`src/lib/data/seed.ts`), avec ces identifiants et ces adresses. Ensuite, la base
 * fait foi : l'équipe les modifie, les supprime ou en crée d'autres dans
 * l'administration. Les trois émissions sont temporaires (décision de la radio).
 */

const ADDED_ON = "2026-12-03";
const dates = { createdAt: ADDED_ON, updatedAt: ADDED_ON };

export const participants: Participant[] = [
  {
    id: "participant-ahmed-lo",
    slug: "ahmed-lo",
    title: "Dr",
    name: "Ahmed Lô",
    status: "published",
    ...dates,
  },
  {
    id: "participant-abdallah-sall",
    slug: "abdallah-sall",
    title: "Oustaze",
    name: "Abdallah Sall",
    status: "published",
    ...dates,
  },
  {
    id: "participant-mariama-mergane",
    slug: "mariama-mergane",
    title: "Sokhna",
    name: "Mariama Mergane",
    status: "published",
    ...dates,
  },
  {
    id: "participant-seydou-diallo",
    slug: "seydou-diallo",
    name: "Seydou Diallo",
    status: "published",
    ...dates,
  },
];

export const emissions: Emission[] = [
  {
    id: "emission-al-fatawa",
    slug: "al-fatawa",
    title: "Al Fatawa",
    cover: {
      src: "/images/emissions/al-fatawa.jpg",
      alt: "Affiche de l'émission Al Fatawa avec Dr Ahmed Lô et Oustaze Abdallah Sall",
      width: 515,
      height: 388,
    },
    participants: [
      { participantId: "participant-ahmed-lo", role: "Cheikh" },
      { participantId: "participant-abdallah-sall", role: "Présentateur" },
    ],
    status: "published",
    sortOrder: 1,
    ...dates,
  },
  {
    id: "emission-espaces-feminins",
    slug: "espaces-feminins",
    title: "Espaces féminins",
    cover: {
      src: "/images/emissions/espaces-feminins.jpg",
      alt: "Affiche de l'émission Espaces féminins avec Sokhna Mariama Mergane",
      width: 206,
      height: 206,
    },
    participants: [{ participantId: "participant-mariama-mergane", role: "Présentatrice" }],
    status: "published",
    sortOrder: 2,
    ...dates,
  },
  {
    id: "emission-ganou-yoor-yoor",
    slug: "ganou-yoor-yoor",
    title: "Ganou Yoor Yoor",
    cover: {
      src: "/images/emissions/ganou-yoor-yoor.jpg",
      alt: "Affiche de l'émission Ganou Yoor Yoor présentée par Seydou Diallo",
      width: 206,
      height: 206,
    },
    participants: [{ participantId: "participant-seydou-diallo", role: "Présentateur" }],
    status: "published",
    sortOrder: 3,
    ...dates,
  },
];
