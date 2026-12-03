import { site } from "@/config/site";

/**
 * TEXTE OFFICIEL de présentation, fourni par la radio.
 * À reproduire tel quel : ne pas le reformuler, le compléter ni le traduire
 * sans accord. Les extraits affichés ailleurs sont des phrases entières de ce texte.
 */
const intro = `${site.name} est une radio islamique basée à ${site.location.city}, au ${site.location.country}.`;

export const presentation = {
  /** Première phrase, utilisée seule là où la place manque (accueil, métadonnées). */
  intro,
  paragraphs: [
    `${intro} Elle a pour vocation de faire connaître l'Islam et ses principes, de diffuser le savoir islamique et de contribuer à une meilleure compréhension de la jurisprudence islamique ainsi que de la culture musulmane.`,
    `À travers ses programmes, ${site.name} entend mettre la connaissance islamique à la portée de ses auditeurs et participer à la transmission des enseignements de l'Islam.`,
  ],
} as const;
