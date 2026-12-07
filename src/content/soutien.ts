import { site } from "@/config/site";
import type { SupportSettings } from "@/lib/domain/donations";

/**
 * CONTENU INITIAL de la rubrique « Soutenir » : texte et numéros officiels communiqués
 * par la radio (décembre 2026). Les deux numéros acceptent Wave et Orange Money.
 *
 * Ces valeurs ne servent qu'à remplir la base au premier démarrage
 * (`src/lib/data/seed.ts`). Ensuite, la base fait foi : la rubrique se modifie dans
 * l'administration (Contenus › Soutenir), sans intervention d'un développeur.
 */
export const initialSupport: SupportSettings = {
  message: `Merci de soutenir la radio ${site.name}. Vos dons au 77 075 83 83 / 78 862 63 39`,
  introduction: `${site.name} est une radio communautaire et islamique. Vos dons l’aident à poursuivre sa mission.`,
  numbers: [
    { number: "77 075 83 83", wave: true, orangeMoney: true },
    { number: "78 862 63 39", wave: true, orangeMoney: true },
  ],
  instructions: [
    "Ouvrez votre application Wave ou Orange Money.",
    "Choisissez l’envoi d’argent (transfert) et saisissez l’un des numéros de la radio indiqués ci-dessus.",
    "Indiquez le montant de votre choix, vérifiez le numéro, puis confirmez le transfert dans l’application.",
  ],
  privacy:
    "Ce site n’enregistre aucun don et n’affiche aucun nom, numéro ou montant de donateur, ni aucun total. Le transfert est traité uniquement par Wave ou Orange Money, selon leurs propres conditions.",
};
