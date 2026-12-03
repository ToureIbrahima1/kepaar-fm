import { site } from "@/config/site";

/**
 * TEXTES PROVISOIRES — à remplacer par les textes officiels de la radio.
 *
 * Ils s'affichent sur le site avec le badge « Texte provisoire » (composant
 * <Provisional>). Pour publier un texte officiel : remplacer la valeur ici,
 * puis retirer le <Provisional> qui l'entoure à l'endroit où il est affiché.
 */
export const placeholders = {
  history: `L’histoire de ${site.name} sera retracée ici à partir des informations officielles transmises par la radio.`,
} as const;
