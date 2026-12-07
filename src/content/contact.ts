import { site } from "@/config/site";
import type { ContactSettings } from "@/lib/domain/contact";

/**
 * CONTENU INITIAL de la rubrique « Contact » : coordonnées officielles communiquées
 * par la radio (décembre 2026).
 *
 * Ces valeurs ne servent qu'à remplir la base au premier démarrage
 * (`src/lib/data/seed.ts`). Ensuite, la base fait foi : les coordonnées se modifient
 * dans l'administration (Contenus › Contact), sans intervention d'un développeur.
 */
export const initialContact: ContactSettings = {
  introduction: `Pour toute question ou suggestion, l’équipe de ${site.name} est joignable par téléphone, WhatsApp, e-mail, Facebook et Telegram.`,
  address: "NDORONG, Kaolack, Sénégal",
  addressVisible: true,
  phone: "+221 77 114 52 65",
  whatsapp: "+221 77 114 52 65",
  email: "kepaarfmtv@gmail.com",
  facebookUrl: "https://www.facebook.com/profile.php?id=61594007762098&sk=reels_tab",
  telegramUrl: "https://t.me/kepaarfm",
};
