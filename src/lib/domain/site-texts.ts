/**
 * Textes éditoriaux du site (présentation, accueil, introductions des rubriques),
 * modifiables depuis l'administration (permission `pages.gerer`).
 * Le nom, la fréquence, la signature et le logo restent fixes (`src/config/site.ts`) :
 * ils sont relevés sur le logo officiel.
 */
export type SiteTexts = {
  /** Texte officiel de présentation, en paragraphes. */
  presentation: string[];
  /** Accroche affichée dans le bandeau d'accueil. */
  homeIntro: string;
  /** Nature de la radio (ex. « radio communautaire et islamique »), reprise sur l'accueil et la page Soutenir. */
  nature: string;
  emissionsIntro: string;
  intervenantsIntro: string;
  archivesIntro: string;
  /** Message affiché tant qu'aucun enregistrement n'est publié. */
  archivesEmpty: string;
};
