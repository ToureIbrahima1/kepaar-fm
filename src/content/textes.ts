import { site } from "@/config/site";
import type { SiteTexts } from "@/lib/domain/site-texts";
import { presentation } from "./presentation";

/**
 * CONTENU INITIAL des textes du site. La présentation est le texte officiel fourni par la
 * radio (`presentation.ts`), reproduit tel quel ; les autres textes sont des phrases
 * factuelles d'interface, sans information inventée.
 *
 * Ces valeurs ne servent qu'à remplir la base au premier démarrage
 * (`src/lib/data/seed.ts`). Ensuite, la base fait foi : les textes se modifient dans
 * l'administration (Contenus › Textes du site), sans intervention d'un développeur.
 */
export const initialTexts: SiteTexts = {
  presentation: [...presentation.paragraphs],
  homeIntro: presentation.intro,
  nature: "radio communautaire et islamique",
  emissionsIntro: `Découvrez les émissions de ${site.name} et les intervenants qui les animent.`,
  intervenantsIntro: `Les intervenants des émissions de ${site.name}.`,
  archivesIntro: `Les enregistrements des émissions de ${site.name}, à réécouter en ligne.`,
  archivesEmpty: "Aucun enregistrement n’est encore disponible. Les émissions apparaîtront ici dès leur publication.",
};
